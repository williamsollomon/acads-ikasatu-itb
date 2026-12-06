import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  getCurrentSessionUser,
  MEMBER_MEDIA_BUCKET,
  sanitizeMemberMediaBuffer,
} from "@/lib/authServer";
import {
  GDRIVE_STORAGE_FOLDERS,
  isGoogleDriveConfigured,
  uploadBufferToGoogleDrive,
} from "@/lib/googleDriveStorage";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MEDIA_BYTES = 8 * 1024 * 1024;

/**
 * Mengunggah foto dokumentasi prestasi (/achievements).
 * Gambar dibersihkan metadata EXIF/GPS-nya lalu disimpan ke folder
 * `Foto Prestasi (Achievements)` di Google Drive (atau fallback ke Supabase Storage).
 */
export async function POST(request: Request) {
  const driveReady = isGoogleDriveConfigured();
  const supabaseReady = isSupabaseConfigured();

  if (!driveReady && !supabaseReady) {
    return NextResponse.json(
      { error: "Penyimpanan media (Google Drive / Supabase) belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }

  const sessionUser = await getCurrentSessionUser();
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk mengunggah foto prestasi." },
      { status: 401 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Pilih file gambar terlebih dahulu." },
        { status: 400 },
      );
    }

    if (file.size <= 0 || file.size > MAX_MEDIA_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 8 MB." },
        { status: 400 },
      );
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const cleanWebp = await sanitizeMemberMediaBuffer(rawBuffer);

    if (driveReady) {
      const uploaded = await uploadBufferToGoogleDrive({
        buffer: cleanWebp,
        fileName: `achievement-${Date.now()}-${randomUUID().slice(0, 8)}.webp`,
        mimeType: "image/webp",
        folderId: GDRIVE_STORAGE_FOLDERS.achievements,
      });

      return NextResponse.json(
        { ok: true, url: uploaded.proxyUrl, storage: "gdrive" },
        { status: 201 },
      );
    }

    const path = `achievements/${sessionUser.id}/${randomUUID().slice(0, 12)}.webp`;
    const adminClient = getSupabaseAdminClient();
    const { error: uploadError } = await adminClient.storage
      .from(MEMBER_MEDIA_BUCKET)
      .upload(path, cleanWebp, {
        contentType: "image/webp",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "Gagal mengunggah foto prestasi ke storage." },
        { status: 500 },
      );
    }

    const base =
      process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") || "";
    const url = `${base}/storage/v1/object/public/${MEMBER_MEDIA_BUCKET}/${path}`;

    return NextResponse.json({ ok: true, url, storage: "supabase" }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses file gambar prestasi.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
