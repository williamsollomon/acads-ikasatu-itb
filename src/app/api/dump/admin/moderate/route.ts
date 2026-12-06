import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  deleteGoogleDriveFile,
  extractGoogleDriveFileId,
  GDRIVE_STORAGE_FOLDERS,
  isGoogleDriveStoragePath,
  moveGoogleDriveFile,
} from "@/lib/googleDriveStorage";
import {
  DUMP_ADMIN_COOKIE,
  DUMP_APPROVED_BUCKET,
  DUMP_PENDING_BUCKET,
  getSupabaseAdminClient,
  verifyAdminAccessToken,
} from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ModerationAction = "approve" | "reject" | "delete";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(DUMP_ADMIN_COOKIE)?.value;
  const session = await verifyAdminAccessToken(token);

  if (!session.ok) {
    return NextResponse.json(
      { error: "Sesi admin tidak valid. Silakan login kembali." },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as {
      id?: unknown;
      action?: unknown;
    };
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const action = body.action as ModerationAction;

    if (!id || !["approve", "reject", "delete"].includes(action)) {
      return NextResponse.json(
        { error: "Parameter moderasi tidak valid." },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdminClient();
    const { data: row, error: fetchError } = await supabase
      .from("dump_photos")
      .select("id, status, storage_path, thumb_path")
      .eq("id", id)
      .single();

    if (fetchError || !row) {
      return NextResponse.json(
        { error: "Foto tidak ditemukan." },
        { status: 404 },
      );
    }

    const fullDriveId = extractGoogleDriveFileId(row.storage_path);
    const thumbDriveId = extractGoogleDriveFileId(row.thumb_path);
    const isDriveBacked = isGoogleDriveStoragePath(row.storage_path) && fullDriveId;

    if (action === "approve") {
      if (row.status === "disetujui") {
        return NextResponse.json({ ok: true, status: "disetujui" });
      }

      if (isDriveBacked && fullDriveId) {
        await Promise.all([
          moveGoogleDriveFile(
            fullDriveId,
            GDRIVE_STORAGE_FOLDERS.dumpPending,
            GDRIVE_STORAGE_FOLDERS.dumpApproved,
          ),
          thumbDriveId
            ? moveGoogleDriveFile(
                thumbDriveId,
                GDRIVE_STORAGE_FOLDERS.dumpPending,
                GDRIVE_STORAGE_FOLDERS.dumpApproved,
              )
            : Promise.resolve(),
        ]);
      } else {
        const [fullDownload, thumbDownload] = await Promise.all([
          supabase.storage.from(DUMP_PENDING_BUCKET).download(row.storage_path),
          supabase.storage.from(DUMP_PENDING_BUCKET).download(row.thumb_path),
        ]);

        if (fullDownload.error || !fullDownload.data || thumbDownload.error || !thumbDownload.data) {
          return NextResponse.json(
            { error: "Gagal mengambil berkas foto dari bucket antrean privat." },
            { status: 500 },
          );
        }

        const [fullBuffer, thumbBuffer] = await Promise.all([
          fullDownload.data.arrayBuffer(),
          thumbDownload.data.arrayBuffer(),
        ]);

        const [fullUp, thumbUp] = await Promise.all([
          supabase.storage
            .from(DUMP_APPROVED_BUCKET)
            .upload(row.storage_path, Buffer.from(fullBuffer), {
              contentType: "image/webp",
              upsert: true,
            }),
          supabase.storage
            .from(DUMP_APPROVED_BUCKET)
            .upload(row.thumb_path, Buffer.from(thumbBuffer), {
              contentType: "image/webp",
              upsert: true,
            }),
        ]);

        if (fullUp.error || thumbUp.error) {
          return NextResponse.json(
            { error: "Gagal memindahkan foto ke bucket publik." },
            { status: 500 },
          );
        }

        await supabase.storage
          .from(DUMP_PENDING_BUCKET)
          .remove([row.storage_path, row.thumb_path]);
      }

      const { error: updateError } = await supabase
        .from("dump_photos")
        .update({
          status: "disetujui",
          approved_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (updateError) {
        return NextResponse.json(
          { error: "Gagal memperbarui status foto." },
          { status: 500 },
        );
      }

      return NextResponse.json({ ok: true, status: "disetujui" });
    }

    if (action === "reject") {
      if (isDriveBacked && fullDriveId) {
        await Promise.all([
          deleteGoogleDriveFile(fullDriveId),
          thumbDriveId ? deleteGoogleDriveFile(thumbDriveId) : Promise.resolve(),
        ]);
      } else {
        await supabase.storage
          .from(DUMP_PENDING_BUCKET)
          .remove([row.storage_path, row.thumb_path]);
      }

      const { error: updateError } = await supabase
        .from("dump_photos")
        .update({ status: "ditolak" })
        .eq("id", id);

      if (updateError) {
        return NextResponse.json(
          { error: "Gagal menolak foto." },
          { status: 500 },
        );
      }

      return NextResponse.json({ ok: true, status: "ditolak" });
    }

    // action === "delete"
    if (isDriveBacked && fullDriveId) {
      await Promise.all([
        deleteGoogleDriveFile(fullDriveId),
        thumbDriveId ? deleteGoogleDriveFile(thumbDriveId) : Promise.resolve(),
      ]);
    } else {
      const targetBucket =
        row.status === "disetujui" ? DUMP_APPROVED_BUCKET : DUMP_PENDING_BUCKET;
      await supabase.storage
        .from(targetBucket)
        .remove([row.storage_path, row.thumb_path]);
    }

    const { error: deleteError } = await supabase
      .from("dump_photos")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json(
        { error: "Gagal menghapus foto dari database." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Permintaan moderasi tidak valid." },
      { status: 400 },
    );
  }
}
