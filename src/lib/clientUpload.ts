export const VERCEL_SAFE_UPLOAD_BYTES = 4_200_000;

interface ClientFallbackPass {
  maxEdge: number | null;
  quality: number;
}

const CLIENT_FALLBACK_PASSES: ClientFallbackPass[] = [
  { maxEdge: null, quality: 0.95 },
  { maxEdge: 4096, quality: 0.92 },
  { maxEdge: 3200, quality: 0.88 },
];

/**
 * Mengirim file asli apa adanya tanpa kompresi di browser apabila ukurannya
 * masih dalam batas aman permintaan Vercel Functions (<= 4.2 MB).
 * Hanya menurunkan ukuran secara lembut jika file > 4.2 MB agar tidak ditolak HTTP 413.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  if (
    typeof window === "undefined" ||
    !file.type.startsWith("image/") ||
    file.size <= VERCEL_SAFE_UPLOAD_BYTES
  ) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar."));
      el.src = objectUrl;
    });

    const cleanName = file.name.replace(/\.[^.]+$/, "") || "media-ikasatu";

    for (const pass of CLIENT_FALLBACK_PASSES) {
      const scale = pass.maxEdge
        ? Math.min(1, pass.maxEdge / Math.max(img.width, img.height))
        : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;

      ctx.drawImage(img, 0, 0, targetW, targetH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", pass.quality),
      );

      if (blob && blob.size <= VERCEL_SAFE_UPLOAD_BYTES) {
        return new File([blob], `${cleanName}.jpg`, { type: "image/jpeg" });
      }
    }

    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
