export type DumpPhotoStatus = "menunggu" | "disetujui" | "ditolak";

export interface DumpPhotoItem {
  id: string;
  imageUrl: string;
  thumbUrl: string;
  caption: string | null;
  width: number;
  height: number;
  createdAt: string;
  ownerUserId?: string | null;
  isSample?: boolean;
  tag?: string;
}

export interface CanvasCardLayout {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  imageWidth: number;
  imageHeight: number;
  rotation: number;
}

export interface ViewportRect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export const DUMP_MAX_FILE_BYTES = 10 * 1024 * 1024;
export const DUMP_MAX_CAPTION_LENGTH = 120;
export const DUMP_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const DUMP_MAX_UPLOADS_PER_HOUR = 5;

const INDONESIAN_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

/**
 * Format tanggal unggah Indonesia, contoh: "5 Desember 2026".
 * Memakai UTC agar konsisten antara SSR dan klien.
 */
export function formatDumpDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return "Tanggal tidak tersedia";
  }
  const day = date.getUTCDate();
  const month = INDONESIAN_MONTHS[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Hash deterministik FNV-1a 32-bit untuk menjaga posisi & rotasi kartu tetap sama setiap dibuka.
 */
export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Generator angka acak deterministik (Mulberry32).
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DUMP_SCATTERED_PAD_X = 12;
export const DUMP_SCATTERED_CHROME_Y = 34;

function normalizeCardDimensions(photo: DumpPhotoItem): {
  imageWidth: number;
  imageHeight: number;
} {
  const safeW = photo.width > 0 ? photo.width : 4;
  const safeH = photo.height > 0 ? photo.height : 5;
  const rawRatio = safeW / safeH;
  const ratio = Math.min(2.4, Math.max(0.45, rawRatio));

  const targetArea = 210 * 210;
  let imageWidth = Math.sqrt(targetArea * ratio);
  let imageHeight = imageWidth / ratio;

  const maxDim = 310;
  if (imageWidth > maxDim) {
    imageWidth = maxDim;
    imageHeight = imageWidth / ratio;
  }
  if (imageHeight > maxDim) {
    imageHeight = maxDim;
    imageWidth = imageHeight * ratio;
  }

  const minDim = 128;
  if (imageWidth < minDim && imageHeight * (minDim / imageWidth) <= maxDim) {
    imageHeight = imageHeight * (minDim / imageWidth);
    imageWidth = minDim;
  } else if (imageHeight < minDim && imageWidth * (minDim / imageHeight) <= maxDim) {
    imageWidth = imageWidth * (minDim / imageHeight);
    imageHeight = minDim;
  }

  return {
    imageWidth: Math.round(imageWidth),
    imageHeight: Math.round(imageHeight),
  };
}

/**
 * Tata letak acak organik yang deterministik di kanvas 2D tak terbatas.
 * Frame kartu menyesuaikan rasio asli foto 1:1 dan menambahkan chrome bingkai di luar area gambar.
 */
export function computeScatteredLayout(
  photos: DumpPhotoItem[],
): Record<string, CanvasCardLayout> {
  const goldenAngle = 2.399963229728653;
  const items: CanvasCardLayout[] = photos.map((photo, index) => {
    const rng = createSeededRng(hashString(photo.id));
    const { imageWidth, imageHeight } = normalizeCardDimensions(photo);
    const width = imageWidth + DUMP_SCATTERED_PAD_X;
    const height = imageHeight + DUMP_SCATTERED_CHROME_Y;

    // Posisi dasar menyebar dari tengah secara seimbang dengan jeda lega
    const radius = index === 0 ? 48 : 225 * Math.sqrt(index + 0.55);
    const angle = index * goldenAngle + (rng() - 0.5) * 0.42;
    const jitterX = (rng() - 0.5) * 76;
    const jitterY = (rng() - 0.5) * 64;
    const rotation = Number(((rng() - 0.5) * 4.4).toFixed(2));

    return {
      id: photo.id,
      x: Math.round(Math.cos(angle) * radius * 1.24 + jitterX),
      y: Math.round(Math.sin(angle) * radius * 0.86 + jitterY),
      width,
      height,
      imageWidth,
      imageHeight,
      rotation,
    };
  });

  // Relaksasi deterministik ringan agar kartu tidak saling menumpuk
  const padX = 56;
  const padY = 64;
  for (let pass = 0; pass < 10; pass += 1) {
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i];
        const b = items[j];
        const minDistX = (a.width + b.width) / 2 + padX;
        const minDistY = (a.height + b.height) / 2 + padY;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = minDistX - Math.abs(dx);
        const overlapY = minDistY - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          if (overlapX < overlapY) {
            const push = (overlapX / 2) * (dx >= 0 ? 1 : -1);
            a.x -= push;
            b.x += push;
          } else {
            const push = (overlapY / 2) * (dy >= 0 ? 1 : -1);
            a.y -= push;
            b.y += push;
          }
        }
      }
    }
  }

  // Pusatkan centroid agar titik (0, 0) selalu tepat di tengah kumpulan foto
  if (items.length > 0) {
    const avgX = items.reduce((sum, item) => sum + item.x, 0) / items.length;
    const avgY = items.reduce((sum, item) => sum + item.y, 0) / items.length;
    for (const item of items) {
      item.x = Math.round(item.x - avgX);
      item.y = Math.round(item.y - avgY);
    }
  }

  const record: Record<string, CanvasCardLayout> = {};
  for (const item of items) {
    record[item.id] = item;
  }
  return record;
}

/**
 * Tata letak rapi satu baris horizontal (filmstrip) seperti animasi transisi di referensi video.
 */
export function computeRowLayout(
  photos: DumpPhotoItem[],
): Record<string, CanvasCardLayout> {
  const targetHeight = 204;
  const gap = 18;
  const sized = photos.map((photo) => {
    const safeW = photo.width > 0 ? photo.width : 4;
    const safeH = photo.height > 0 ? photo.height : 5;
    const ratio = Math.min(2.4, Math.max(0.45, safeW / safeH));
    const width = Math.round(targetHeight * ratio);
    return {
      id: photo.id,
      width,
      height: targetHeight,
      imageWidth: width,
      imageHeight: targetHeight,
    };
  });

  const totalWidth =
    sized.reduce((sum, item) => sum + item.width, 0) +
    Math.max(0, sized.length - 1) * gap;

  let cursorX = -totalWidth / 2;
  const record: Record<string, CanvasCardLayout> = {};

  for (const item of sized) {
    const centerX = Math.round(cursorX + item.width / 2);
    record[item.id] = {
      id: item.id,
      x: centerX,
      y: 0,
      width: item.width,
      height: item.height,
      imageWidth: item.imageWidth,
      imageHeight: item.imageHeight,
      rotation: 0,
    };
    cursorX += item.width + gap;
  }

  return record;
}

/**
 * Viewport culling: hanya mengembalikan ID foto yang berada di dalam area pandang + margin.
 */
export function getVisiblePhotoIds(
  photos: DumpPhotoItem[],
  layouts: Record<string, CanvasCardLayout>,
  viewport: ViewportRect,
  margin = 240,
): string[] {
  const minX = viewport.minX - margin;
  const maxX = viewport.maxX + margin;
  const minY = viewport.minY - margin;
  const maxY = viewport.maxY + margin;

  const visible: string[] = [];
  for (const photo of photos) {
    const box = layouts[photo.id];
    if (!box) continue;
    const halfW = box.width / 2 + 24;
    const halfH = box.height / 2 + 44;
    const intersects =
      box.x + halfW >= minX &&
      box.x - halfW <= maxX &&
      box.y + halfH >= minY &&
      box.y - halfH <= maxY;
    if (intersects) {
      visible.push(photo.id);
    }
  }
  return visible;
}

export interface UploadValidationInput {
  mimeType: string;
  sizeBytes: number;
  caption: string;
  consent: boolean;
}

export interface UploadValidationResult {
  valid: boolean;
  error?: string;
  cleanCaption: string | null;
}

export function validateUploadMetadata(
  input: UploadValidationInput,
): UploadValidationResult {
  if (!input.consent) {
    return {
      valid: false,
      error: "Centang pernyataan izin terlebih dahulu sebelum mengunggah foto.",
      cleanCaption: null,
    };
  }

  const normalizedMime = input.mimeType.trim().toLowerCase();
  const isAllowedMime = (DUMP_ALLOWED_MIME_TYPES as readonly string[]).includes(
    normalizedMime,
  );
  if (!isAllowedMime) {
    return {
      valid: false,
      error: "Format foto harus JPG, PNG, atau WebP.",
      cleanCaption: null,
    };
  }

  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
    return {
      valid: false,
      error: "File foto kosong atau tidak terbaca.",
      cleanCaption: null,
    };
  }

  if (input.sizeBytes > DUMP_MAX_FILE_BYTES) {
    return {
      valid: false,
      error: "Ukuran file asli maksimal 10 MB.",
      cleanCaption: null,
    };
  }

  const trimmedCaption = input.caption.trim();
  if (trimmedCaption.length > DUMP_MAX_CAPTION_LENGTH) {
    return {
      valid: false,
      error: `Caption maksimal ${DUMP_MAX_CAPTION_LENGTH} karakter.`,
      cleanCaption: null,
    };
  }

  return {
    valid: true,
    cleanCaption: trimmedCaption.length > 0 ? trimmedCaption : null,
  };
}

export function checkRateLimitWindow(
  timestampsIso: string[],
  nowMs = Date.now(),
  limit = DUMP_MAX_UPLOADS_PER_HOUR,
  windowMs = 60 * 60 * 1000,
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const cutoff = nowMs - windowMs;
  const recent = timestampsIso
    .map((iso) => new Date(iso).getTime())
    .filter((ms) => Number.isFinite(ms) && ms > cutoff)
    .sort((a, b) => a - b);

  if (recent.length >= limit) {
    const oldestInWindow = recent[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + windowMs - nowMs) / 1000),
    );
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSeconds: 0,
  };
}
