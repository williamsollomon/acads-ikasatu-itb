import { NextResponse } from "next/server";
import { canEditDumpPhoto } from "@/lib/auth";
import { getCurrentSessionUser } from "@/lib/authServer";
import { DUMP_MAX_CAPTION_LENGTH } from "@/lib/dump";
import {
  deleteGoogleDriveFile,
  extractGoogleDriveFileId,
  isGoogleDriveStoragePath,
} from "@/lib/googleDriveStorage";
import {
  DUMP_APPROVED_BUCKET,
  DUMP_PENDING_BUCKET,
  getSupabaseAdminClient,
  isSupabaseConfigured,
} from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }

  const sessionUser = await getCurrentSessionUser();
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const supabase = getSupabaseAdminClient();
  const { data: row, error: fetchError } = await supabase
    .from("dump_photos")
    .select("id, owner_user_id")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !row) {
    return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  }

  if (!canEditDumpPhoto(sessionUser, row.owner_user_id)) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk mengedit foto ini." },
      { status: 403 },
    );
  }

  try {
    const body = (await request.json()) as { caption?: unknown };
    const captionRaw = typeof body.caption === "string" ? body.caption.trim() : "";
    if (captionRaw.length > DUMP_MAX_CAPTION_LENGTH) {
      return NextResponse.json(
        { error: `Caption maksimal ${DUMP_MAX_CAPTION_LENGTH} karakter.` },
        { status: 400 },
      );
    }

    const cleanCaption = captionRaw.length > 0 ? captionRaw : null;
    const { error: updateErr } = await supabase
      .from("dump_photos")
      .update({ caption: cleanCaption })
      .eq("id", id);

    if (updateErr) {
      return NextResponse.json(
        { error: "Gagal memperbarui keterangan foto." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, caption: cleanCaption });
  } catch {
    return NextResponse.json(
      { error: "Permintaan edit foto tidak valid." },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }

  const sessionUser = await getCurrentSessionUser();
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  const supabase = getSupabaseAdminClient();
  const { data: row, error: fetchError } = await supabase
    .from("dump_photos")
    .select("id, status, storage_path, thumb_path, owner_user_id")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !row) {
    return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  }

  if (!canEditDumpPhoto(sessionUser, row.owner_user_id)) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk menghapus foto ini." },
      { status: 403 },
    );
  }

  const fullDriveId = extractGoogleDriveFileId(row.storage_path);
  const thumbDriveId = extractGoogleDriveFileId(row.thumb_path);

  if (isGoogleDriveStoragePath(row.storage_path) && fullDriveId) {
    await Promise.all([
      deleteGoogleDriveFile(fullDriveId),
      thumbDriveId ? deleteGoogleDriveFile(thumbDriveId) : Promise.resolve(),
    ]);
  } else {
    const bucket =
      row.status === "disetujui" ? DUMP_APPROVED_BUCKET : DUMP_PENDING_BUCKET;
    await supabase.storage
      .from(bucket)
      .remove([row.storage_path, row.thumb_path]);
  }

  const { error: deleteErr } = await supabase
    .from("dump_photos")
    .delete()
    .eq("id", id);

  if (deleteErr) {
    return NextResponse.json(
      { error: "Gagal menghapus foto dari database." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
