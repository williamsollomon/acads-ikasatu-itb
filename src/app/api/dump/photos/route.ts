import { NextResponse } from "next/server";
import type { DumpPhotoItem } from "@/lib/dump";
import {
  buildPublicApprovedUrl,
  getSupabaseAdminClient,
  isSupabaseConfigured,
} from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

interface ApprovedPhotoRow {
  id: string;
  caption: string | null;
  storage_path: string;
  thumb_path: string;
  width: number;
  height: number;
  created_at: string;
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      photos: [] as DumpPhotoItem[],
    });
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("dump_photos")
      .select("id, caption, storage_path, thumb_path, width, height, created_at")
      .eq("status", "disetujui")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      return NextResponse.json(
        { configured: true, error: "Gagal memuat foto dari database." },
        { status: 500 },
      );
    }

    const photos: DumpPhotoItem[] = ((data ?? []) as ApprovedPhotoRow[]).map(
      (row) => ({
        id: row.id,
        imageUrl: buildPublicApprovedUrl(row.storage_path),
        thumbUrl: buildPublicApprovedUrl(row.thumb_path),
        caption: row.caption,
        width: row.width,
        height: row.height,
        createdAt: row.created_at,
      }),
    );

    return NextResponse.json({
      configured: true,
      photos,
    });
  } catch {
    return NextResponse.json(
      { configured: true, error: "Terjadi kesalahan saat menghubungi server." },
      { status: 500 },
    );
  }
}
