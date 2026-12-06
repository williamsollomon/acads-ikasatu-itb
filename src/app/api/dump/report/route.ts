import { NextResponse } from "next/server";
import {
  extractClientIp,
  getSupabaseAdminClient,
  hashVisitorIdentifier,
  isSupabaseConfigured,
} from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Fitur laporan aktif setelah Supabase dikonfigurasi." },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json()) as {
      photoId?: unknown;
      reason?: unknown;
    };
    const photoId = typeof body.photoId === "string" ? body.photoId.trim() : "";
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";

    if (!photoId) {
      return NextResponse.json(
        { error: "ID foto tidak valid." },
        { status: 400 },
      );
    }
    if (reason.length < 3 || reason.length > 240) {
      return NextResponse.json(
        { error: "Alasan laporan harus antara 3 sampai 240 karakter." },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdminClient();
    const reporterHash = hashVisitorIdentifier(extractClientIp(request));

    const { data: photo, error: photoError } = await supabase
      .from("dump_photos")
      .select("id, status, report_count")
      .eq("id", photoId)
      .single();

    if (photoError || !photo || photo.status !== "disetujui") {
      return NextResponse.json(
        { error: "Foto tidak ditemukan." },
        { status: 404 },
      );
    }

    const { data: existingReport } = await supabase
      .from("dump_reports")
      .select("id")
      .eq("photo_id", photoId)
      .eq("reporter_hash", reporterHash)
      .limit(1);

    if (existingReport && existingReport.length > 0) {
      return NextResponse.json(
        { error: "Kamu sudah melaporkan foto ini sebelumnya." },
        { status: 429 },
      );
    }

    const { error: insertError } = await supabase.from("dump_reports").insert({
      photo_id: photoId,
      reason,
      reporter_hash: reporterHash,
    });

    if (insertError) {
      return NextResponse.json(
        { error: "Gagal mengirim laporan." },
        { status: 500 },
      );
    }

    await supabase
      .from("dump_photos")
      .update({ report_count: Number(photo.report_count ?? 0) + 1 })
      .eq("id", photoId);

    return NextResponse.json({
      ok: true,
      message: "Laporan diterima. Admin akan meninjau foto ini.",
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan laporan tidak valid." },
      { status: 400 },
    );
  }
}
