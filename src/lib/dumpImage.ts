import sharp from "sharp";
import { sanitizeFullQualityWebp } from "./mediaSanitize";

export interface SanitizedDumpImage {
  fullBuffer: Buffer;
  thumbBuffer: Buffer;
  width: number;
  height: number;
  contentType: "image/webp";
}

/**
 * Validasi magic bytes gambar, putar sesuai orientasi EXIF, encode ke WebP resolusi penuh,
 * buat thumbnail tajam siap-Retina, serta hapus seluruh metadata EXIF/GPS secara permanen.
 */
export async function sanitizeAndCreateThumb(
  inputBuffer: Buffer,
): Promise<SanitizedDumpImage> {
  const fullResult = await sanitizeFullQualityWebp(inputBuffer);

  const thumbBuffer = await sharp(fullResult.buffer)
    .resize({
      width: 1200,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 92, smartSubsample: true })
    .toBuffer();

  return {
    fullBuffer: fullResult.buffer,
    thumbBuffer,
    width: fullResult.width,
    height: fullResult.height,
    contentType: "image/webp",
  };
}
