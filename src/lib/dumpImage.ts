import sharp from "sharp";

const ALLOWED_SHARP_FORMATS = new Set(["jpeg", "png", "webp"]);

export interface SanitizedDumpImage {
  fullBuffer: Buffer;
  thumbBuffer: Buffer;
  width: number;
  height: number;
  contentType: "image/webp";
}

/**
 * Validasi magic bytes gambar, putar sesuai orientasi EXIF, encode ulang ke WebP,
 * serta hapus seluruh metadata EXIF/GPS/XMP/IPTC/ICC secara permanen.
 */
export async function sanitizeAndCreateThumb(
  inputBuffer: Buffer,
): Promise<SanitizedDumpImage> {
  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new Error("Buffer gambar tidak valid.");
  }

  const probe = sharp(inputBuffer, { failOn: "error" });
  const meta = await probe.metadata();

  if (!meta.format || !ALLOWED_SHARP_FORMATS.has(meta.format)) {
    throw new Error("Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP.");
  }

  // .rotate() membaca orientasi EXIF lalu mengaplikasikannya ke piksel;
  // karena .withMetadata() TIDAK dipanggil, seluruh EXIF & GPS terhapus saat encode ulang.
  const fullResult = await sharp(inputBuffer, { failOn: "error" })
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const thumbBuffer = await sharp(fullResult.data)
    .resize({
      width: 520,
      height: 520,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 76 })
    .toBuffer();

  return {
    fullBuffer: fullResult.data,
    thumbBuffer,
    width: fullResult.info.width,
    height: fullResult.info.height,
    contentType: "image/webp",
  };
}
