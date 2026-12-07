import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { isAdmin } from "@/lib/auth";
import { getCurrentSessionUser, MEMBER_MEDIA_BUCKET } from "@/lib/authServer";
import {
  GDRIVE_STORAGE_FOLDERS,
  isGoogleDriveConfigured,
  uploadBufferToGoogleDrive,
} from "@/lib/googleDriveStorage";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SITE_MEDIA_BYTES = 10 * 1024 * 1024;
type SiteMediaSlot = "hero-photo" | "hero-bg" | "footer-bg";

function normalizeSlot(raw: unknown): SiteMediaSlot {
  if (raw === "hero-bg") return "hero-bg";
  if (raw === "footer-bg") return "footer-bg";
  return "hero-photo";
}

async function sanitizeSiteAssetBuffer(inputBuffer: Buffer): Promise<Buffer> {
  const meta = await sharp(inputBuffer, { failOn: "error" }).metadata();
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) {
    throw new Error("Format gambar harus JPG, PNG, atau WebP.");
  }

  return sharp(inputBuffer, { failOn: "error" })
    .rotate()
    .resize({
      width: 2000,
      height: 2000,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 86 })
    .toBuffer();
}

/**
 * Mengunggah foto aset website (Foto Preview Hero, Background Hero, Background Footer)
 * khusus Admin. Metadata EXIF/GPS otomatis dibersihkan di server.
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
  if (!isAdmin(sessionUser)) {
    return NextResponse.json(
      { error: "Hanya admin yang dapat mengunggah aset Hero dan Footer website." },
      { status: 403 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const slot = normalizeSlot(formData.get("slot"));

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Pilih file gambar terlebih dahulu." },
        { status: 400 },
      );
    }

    if (file.size <= 0 || file.size > MAX_SITE_MEDIA_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 10 MB." },
        { status: 400 },
      );
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const cleanWebp = await sanitizeSiteAssetBuffer(rawBuffer);

    if (driveReady) {
      const uploaded = await uploadBufferToGoogleDrive({
        buffer: cleanWebp,
        fileName: `site-${slot}-${Date.now()}-${randomUUID().slice(0, 8)}.webp`,
        mimeType: "image/webp",
        folderId: GDRIVE_STORAGE_FOLDERS.websiteAssets,
      });

      return NextResponse.json(
        { ok: true, url: uploaded.proxyUrl, storage: "gdrive" },
        { status: 201 },
      );
    }

    const path = `site-assets/${slot}-${Date.now()}-${randomUUID().slice(0, 10)}.webp`;
    const adminClient = getSupabaseAdminClient();
    const { error: uploadError } = await adminClient.storage
      .from(MEMBER_MEDIA_BUCKET)
      .upload(path, cleanWebp, {
        contentType: "image/webp",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "Gagal mengunggah foto aset website ke storage." },
        { status: 500 },
      );
    }

    const base =
      process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") || "";
    const url = `${base}/storage/v1/object/public/${MEMBER_MEDIA_BUCKET}/${path}`;

    return NextResponse.json(
      { ok: true, url, storage: "supabase" },
      { status: 201 },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses file gambar.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
