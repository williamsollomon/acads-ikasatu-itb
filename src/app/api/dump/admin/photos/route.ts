import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { DumpPhotoStatus } from "@/lib/dump";
import {
  buildGoogleDriveProxyUrl,
  extractGoogleDriveFileId,
} from "@/lib/googleDriveStorage";
import {
  buildPublicApprovedUrl,
  DUMP_ADMIN_COOKIE,
  DUMP_PENDING_BUCKET,
  getSupabaseAdminClient,
  verifyAdminAccessToken,
} from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

interface AdminPhotoRow {
  id: string;
  status: DumpPhotoStatus;
  caption: string | null;
  storage_path: string;
  thumb_path: string;
  width: number;
  height: number;
  report_count: number;
  created_at: string;
  approved_at: string | null;
}

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(DUMP_ADMIN_COOKIE)?.value;
  const session = await verifyAdminAccessToken(token);

  if (!session.ok) {
    return NextResponse.json(
      { error: "Sesi admin tidak valid. Silakan login kembali." },
      { status: 401 },
    );
  }

  const url = new URL(request.url);
  const statusFilter = url.searchParams.get("status");
  const supabase = getSupabaseAdminClient();

  let query = supabase
    .from("dump_photos")
    .select(
      "id, status, caption, storage_path, thumb_path, width, height, report_count, created_at, approved_at",
    )
    .order("created_at", { ascending: false })
    .limit(150);

  if (
    statusFilter === "menunggu" ||
    statusFilter === "disetujui" ||
    statusFilter === "ditolak"
  ) {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Gagal mengambil daftar foto moderasi." },
      { status: 500 },
    );
  }

  const rows = (data ?? []) as AdminPhotoRow[];
  const items = await Promise.all(
    rows.map(async (row) => {
      let thumbUrl = "";
      let imageUrl = "";
      const thumbDriveId = extractGoogleDriveFileId(row.thumb_path);
      const fullDriveId = extractGoogleDriveFileId(row.storage_path);

      if (thumbDriveId && fullDriveId) {
        thumbUrl = buildGoogleDriveProxyUrl(thumbDriveId);
        imageUrl = buildGoogleDriveProxyUrl(fullDriveId);
      } else if (row.status === "disetujui") {
        thumbUrl = buildPublicApprovedUrl(row.thumb_path);
        imageUrl = buildPublicApprovedUrl(row.storage_path);
      } else if (row.status === "menunggu") {
        // URL bertanda tangan berumur pendek khusus admin untuk meninjau bucket privat
        const [thumbSign, fullSign] = await Promise.all([
          supabase.storage
            .from(DUMP_PENDING_BUCKET)
            .createSignedUrl(row.thumb_path, 600),
          supabase.storage
            .from(DUMP_PENDING_BUCKET)
            .createSignedUrl(row.storage_path, 600),
        ]);
        thumbUrl = thumbSign.data?.signedUrl ?? "";
        imageUrl = fullSign.data?.signedUrl ?? "";
      }

      return {
        id: row.id,
        status: row.status,
        caption: row.caption,
        width: row.width,
        height: row.height,
        reportCount: row.report_count,
        createdAt: row.created_at,
        approvedAt: row.approved_at,
        thumbUrl,
        imageUrl,
      };
    }),
  );

  return NextResponse.json({ items });
}
