import sharp from "sharp";

const ALLOWED_SHARP_FORMATS = new Set(["jpeg", "png", "webp"]);

/**
 * Batas aman ukuran output agar tetap lancar melewati batas respons 4.5 MB Vercel Functions
 * saat disajikan oleh endpoint proxy `/api/media/gdrive/[fileId]`.
 */
export const MAX_PROXY_SAFE_BYTES = 4_100_000;

export interface SanitizedFullQualityImage {
  buffer: Buffer;
  width: number;
  height: number;
  contentType: "image/webp";
}

interface FallbackPass {
  quality: number;
  maxEdge?: number;
}

const FALLBACK_PASSES: FallbackPass[] = [
  { quality: 92 },
  { quality: 88 },
  { maxEdge: 3840, quality: 90 },
  { maxEdge: 3200, quality: 86 },
];

/**
 * Validasi magic bytes gambar, aplikasikan orientasi EXIF (.rotate()),
 * hapus seluruh metadata EXIF/GPS/XMP/IPTC/ICC secara permanen, dan pertahankan
 * resolusi serta ketajaman asli tanpa kompresi/downsizing agresif.
 */
export async function sanitizeFullQualityWebp(
  inputBuffer: Buffer,
): Promise<SanitizedFullQualityImage> {
  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new Error("Buffer gambar tidak valid.");
  }

  const meta = await sharp(inputBuffer, { failOn: "error" }).metadata();
  if (!meta.format || !ALLOWED_SHARP_FORMATS.has(meta.format)) {
    throw new Error("Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP.");
  }

  if (meta.format === "png") {
    const losslessRes = await sharp(inputBuffer, { failOn: "error" })
      .rotate()
      .webp({ lossless: true })
      .toBuffer({ resolveWithObject: true });

    if (losslessRes.data.byteLength <= MAX_PROXY_SAFE_BYTES) {
      return {
        buffer: losslessRes.data,
        width: losslessRes.info.width,
        height: losslessRes.info.height,
        contentType: "image/webp",
      };
    }
  }

  const ultraRes = await sharp(inputBuffer, { failOn: "error" })
    .rotate()
    .webp({ quality: 96, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });

  if (ultraRes.data.byteLength <= MAX_PROXY_SAFE_BYTES) {
    return {
      buffer: ultraRes.data,
      width: ultraRes.info.width,
      height: ultraRes.info.height,
      contentType: "image/webp",
    };
  }

  let latest = ultraRes;
  for (const pass of FALLBACK_PASSES) {
    let pipeline = sharp(inputBuffer, { failOn: "error" }).rotate();
    if (pass.maxEdge) {
      pipeline = pipeline.resize({
        width: pass.maxEdge,
        height: pass.maxEdge,
        fit: "inside",
        withoutEnlargement: true,
      });
    }
    latest = await pipeline
      .webp({ quality: pass.quality, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });

    if (latest.data.byteLength <= MAX_PROXY_SAFE_BYTES) {
      return {
        buffer: latest.data,
        width: latest.info.width,
        height: latest.info.height,
        contentType: "image/webp",
      };
    }
  }

  return {
    buffer: latest.data,
    width: latest.info.width,
    height: latest.info.height,
    contentType: "image/webp",
  };
}
