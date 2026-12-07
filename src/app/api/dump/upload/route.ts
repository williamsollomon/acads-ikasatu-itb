import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/authServer";
import { validateUploadMetadata } from "@/lib/dump";
import { sanitizeAndCreateThumb } from "@/lib/dumpImage";
import {
  GDRIVE_STORAGE_FOLDERS,
  isGoogleDriveConfigured,
  uploadBufferToGoogleDrive,
} from "@/lib/googleDriveStorage";
import {
  buildPublicApprovedUrl,
  DUMP_APPROVED_BUCKET,
  extractClientIp,
  getSupabaseAdminClient,
  hashVisitorIdentifier,
  isSupabaseConfigured,
} from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Supabase belum dikonfigurasi pada server (.env.local). Hubungi pengurus untuk mengaktifkan unggah foto.",
      },
      { status: 503 },
    );
  }

  const sessionUser = await getCurrentSessionUser();
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk mengunggah foto ke Dump." },
      { status: 401 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const captionRaw = String(formData.get("caption") ?? "");
    const consentRaw = String(formData.get("consent") ?? "");
    const consent = consentRaw === "true" || consentRaw === "on" || consentRaw === "1";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Pilih file foto terlebih dahulu." },
        { status: 400 },
      );
    }

    const validation = validateUploadMetadata({
      mimeType: file.type,
      sizeBytes: file.size,
      caption: captionRaw,
      consent,
    });

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const supabase = getSupabaseAdminClient();
    const uploaderHash = hashVisitorIdentifier(extractClientIp(request));

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    let sanitized;
    try {
      sanitized = await sanitizeAndCreateThumb(rawBuffer);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "File gambar rusak atau formatnya tidak valid.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const photoId = randomUUID();
    const useGoogleDrive = isGoogleDriveConfigured();
    let fullPath = `${photoId}/full.webp`;
    let thumbPath = `${photoId}/thumb.webp`;
    let imageUrl = "";
    let thumbUrl = "";

    if (useGoogleDrive) {
      const [fullDrive, thumbDrive] = await Promise.all([
        uploadBufferToGoogleDrive({
          buffer: sanitized.fullBuffer,
          fileName: `${photoId}-full.webp`,
          mimeType: sanitized.contentType,
          folderId: GDRIVE_STORAGE_FOLDERS.dumpApproved,
        }),
        uploadBufferToGoogleDrive({
          buffer: sanitized.thumbBuffer,
          fileName: `${photoId}-thumb.webp`,
          mimeType: sanitized.contentType,
          folderId: GDRIVE_STORAGE_FOLDERS.dumpApproved,
        }),
      ]);
      fullPath = fullDrive.storagePath;
      thumbPath = thumbDrive.storagePath;
      imageUrl = fullDrive.proxyUrl;
      thumbUrl = thumbDrive.proxyUrl;
    } else {
      const fullUpload = await supabase.storage
        .from(DUMP_APPROVED_BUCKET)
        .upload(fullPath, sanitized.fullBuffer, {
          contentType: sanitized.contentType,
          upsert: false,
        });

      if (fullUpload.error) {
        return NextResponse.json(
          { error: "Gagal menyimpan foto ke penyimpanan Dump." },
          { status: 500 },
        );
      }

      const thumbUpload = await supabase.storage
        .from(DUMP_APPROVED_BUCKET)
        .upload(thumbPath, sanitized.thumbBuffer, {
          contentType: sanitized.contentType,
          upsert: false,
        });

      if (thumbUpload.error) {
        await supabase.storage.from(DUMP_APPROVED_BUCKET).remove([fullPath]);
        return NextResponse.json(
          { error: "Gagal menyimpan thumbnail foto ke penyimpanan Dump." },
          { status: 500 },
        );
      }

      imageUrl = buildPublicApprovedUrl(fullPath);
      thumbUrl = buildPublicApprovedUrl(thumbPath);
    }

    const nowIso = new Date().toISOString();
    const { error: insertError } = await supabase.from("dump_photos").insert({
      id: photoId,
      status: "disetujui",
      approved_at: nowIso,
      caption: validation.cleanCaption,
      storage_path: fullPath,
      thumb_path: thumbPath,
      width: sanitized.width,
      height: sanitized.height,
      uploader_hash: uploaderHash,
      owner_user_id: sessionUser.id,
    });

    if (insertError) {
      if (!useGoogleDrive) {
        await supabase.storage
          .from(DUMP_APPROVED_BUCKET)
          .remove([fullPath, thumbPath]);
      }
      return NextResponse.json(
        { error: "Gagal mencatat data foto ke database." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        id: photoId,
        status: "disetujui",
        photo: {
          id: photoId,
          imageUrl,
          thumbUrl,
          caption: validation.cleanCaption,
          width: sanitized.width,
          height: sanitized.height,
          createdAt: nowIso,
          ownerUserId: sessionUser.id,
        },
        message:
          "Foto berhasil diunggah (metadata EXIF/GPS dibersihkan) dan langsung tampil di kanvas Dump!",
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan tak terduga saat memproses unggahan." },
      { status: 500 },
    );
  }
}
