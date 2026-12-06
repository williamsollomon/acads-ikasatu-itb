"use client";

import { useEffect, useRef, useState } from "react";
import {
  DUMP_ALLOWED_MIME_TYPES,
  DUMP_MAX_CAPTION_LENGTH,
  DUMP_MAX_FILE_BYTES,
  validateUploadMetadata,
  type DumpPhotoItem,
} from "@/lib/dump";
import { useAuth } from "@/components/auth/AuthProvider";
import { CheckIcon, CloseIcon, UploadIcon } from "@/components/ui/Icons";

interface DumpUploadModalProps {
  open: boolean;
  configured: boolean;
  onClose: () => void;
  onDemoUpload?: (photo: DumpPhotoItem) => void;
}

async function compressImageInBrowser(file: File): Promise<File> {
  if (typeof window === "undefined" || !file.type.startsWith("image/")) {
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

    const maxEdge = 1800;
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, 0.84),
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const ext = outputType === "image/png" ? "png" : "jpg";
    const cleanName = file.name.replace(/\.[^.]+$/, "") || "dump-foto";
    return new File([blob], `${cleanName}.${ext}`, { type: outputType });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function fileToDemoDumpItem(
  file: File,
  caption: string | null,
  ownerUserId: string,
): Promise<DumpPhotoItem> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar."));
      el.src = objectUrl;
    });

    const maxEdge = 1200;
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas browser tidak tersedia.");
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL("image/webp", 0.82);

    return {
      id: `demo-upload-${Date.now().toString(36)}`,
      imageUrl: dataUrl,
      thumbUrl: dataUrl,
      caption,
      width: targetW,
      height: targetH,
      createdAt: new Date().toISOString(),
      ownerUserId,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function DumpUploadModal({
  open,
  configured,
  onClose,
  onDemoUpload,
}: DumpUploadModalProps) {
  const { user } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, submitting, onClose]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!open) return null;

  const handleFileChange = (file: File | null) => {
    setError(null);
    setSuccessMessage(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!(DUMP_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
      setError("Format foto harus JPG, PNG, atau WebP.");
      setSelectedFile(null);
      return;
    }

    if (file.size > DUMP_MAX_FILE_BYTES) {
      setError("Ukuran file asli maksimal 10 MB.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const resetForm = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    setCaption("");
    setConsent(false);
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!selectedFile) {
      setError("Pilih file foto terlebih dahulu.");
      return;
    }

    const validation = validateUploadMetadata({
      mimeType: selectedFile.type,
      sizeBytes: selectedFile.size,
      caption,
      consent,
    });
    if (!validation.valid) {
      setError(validation.error ?? "Data unggahan belum lengkap.");
      return;
    }

    if (!configured) {
      if (!user || !onDemoUpload) {
        setError("Masuk terlebih dahulu untuk mengunggah foto.");
        return;
      }
      setSubmitting(true);
      try {
        const newPhoto = await fileToDemoDumpItem(
          selectedFile,
          validation.cleanCaption,
          user.id,
        );
        onDemoUpload(newPhoto);
        setSuccessMessage(
          "Foto berhasil ditambahkan ke kanvas simulasi lokal (kamu dapat mengedit atau menghapus foto ini kapan saja).",
        );
        resetForm();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal memproses foto lokal.",
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const compressed = await compressImageInBrowser(selectedFile);
      const formData = new FormData();
      formData.append("file", compressed);
      formData.append("caption", caption.trim());
      formData.append("consent", "true");

      const response = await fetch("/api/dump/upload", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setError(payload.error ?? "Gagal mengunggah foto.");
        return;
      }

      setSuccessMessage(
        payload.message ??
          "Foto berhasil dikirim dan menunggu persetujuan admin.",
      );
      resetForm();
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dump-upload-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171614]/55 backdrop-blur-sm animate-backdrop-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#F5F2EB] border border-[#DFD9CC] shadow-window overflow-hidden animate-folder-spring">
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-[#E5E0D5]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#7A756B]">
              DUMP FOTO • ANGGOTA IKASATU
            </p>
            <h2
              id="dump-upload-title"
              className="mt-1 font-dump-display text-4xl leading-none tracking-tight text-[#171614]"
            >
              Kiriman Baru
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal unggah"
            className="pressable inline-flex h-9 w-9 items-center justify-center rounded-full bg-white border border-[#E2DDD2] text-[#171614] hover:border-[#171614]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {!configured && (
            <div className="rounded-xl bg-white border border-[#E2DDD2] px-4 py-3 text-xs leading-relaxed text-[#5C574E]">
              Server sedang berjalan dalam mode pratinjau lokal karena variabel{" "}
              <code className="font-mono text-[#171614]">.env.local</code> Supabase belum
              diisi. Formulir tetap bisa dicoba untuk melihat validasinya.
            </div>
          )}

          {successMessage && (
            <div className="rounded-xl bg-[#171614] text-[#F5F2EB] px-4 py-3.5 text-sm flex items-start gap-3">
              <CheckIcon className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{successMessage}</p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-white border border-[#C96442] px-4 py-3 text-sm text-[#9B3B1E]"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="dump-file-input"
              className="block text-xs font-mono uppercase tracking-[0.14em] text-[#6B665D] mb-2"
            >
              Pilih Foto (JPG, PNG, WebP • Maks 10 MB)
            </label>
            <input
              ref={inputRef}
              id="dump-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="w-full rounded-xl border border-dashed border-[#C7C0B2] bg-white hover:border-[#171614] transition-colors p-4 text-left"
            >
              {previewUrl && selectedFile ? (
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Pratinjau foto yang dipilih"
                    className="h-20 w-20 rounded-lg object-cover border border-[#E6E1D6] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#171614] truncate">
                      {selectedFile.name}
                    </p>
                    <p className="mt-1 font-mono text-xs text-[#757067] tabular-nums">
                      {formatBytes(selectedFile.size)} • Dikompres otomatis sebelum kirim
                    </p>
                    <span className="mt-2 inline-block text-xs underline underline-offset-4 text-[#171614]">
                      Ganti file
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-5 flex flex-col items-center justify-center text-center">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F2EB] border border-[#E5E0D5] text-[#171614]">
                    <UploadIcon className="h-4 w-4" />
                  </span>
                  <p className="mt-3 text-sm font-medium text-[#171614]">
                    Klik untuk memilih foto dari perangkat
                  </p>
                  <p className="mt-1 text-xs text-[#757067]">
                    Metadata EXIF &amp; lokasi GPS otomatis dihapus oleh server
                  </p>
                </div>
              )}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="dump-caption-input"
                className="text-xs font-mono uppercase tracking-[0.14em] text-[#6B665D]"
              >
                Caption Opsional
              </label>
              <span className="font-mono text-[11px] text-[#7A756B] tabular-nums">
                {caption.length} / {DUMP_MAX_CAPTION_LENGTH}
              </span>
            </div>
            <textarea
              id="dump-caption-input"
              rows={2}
              maxLength={DUMP_MAX_CAPTION_LENGTH}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Cerita singkat di balik foto ini..."
              className="w-full rounded-xl bg-white border border-[#DED8CB] px-3.5 py-2.5 text-sm text-[#171614] placeholder:text-[#9A9488] focus:border-[#171614] focus:outline-none resize-none"
            />
          </div>

          <label className="flex items-start gap-3 rounded-xl bg-white border border-[#E5E0D5] p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#BEB7A9] accent-[#171614]"
            />
            <span className="text-xs leading-relaxed text-[#4A463F]">
              Saya menyatakan berhak membagikan foto ini dan orang-orang di dalamnya
              setuju ditampilkan di Acads Ikasatu ITB.
            </span>
          </label>

          <p className="text-[11px] leading-relaxed text-[#7A756B]">
            Tanggal unggah dicatat otomatis oleh server. Foto baru berstatus{" "}
            <span className="font-medium text-[#171614]">menunggu</span> dan baru tampil
            di kanvas publik setelah disetujui admin.
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="pressable rounded-full px-4 py-2.5 text-xs font-medium text-[#5A554C] hover:text-[#171614]"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="pressable inline-flex items-center gap-2 rounded-full bg-[#171614] px-5 py-2.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29] disabled:opacity-50"
            >
              <UploadIcon className="h-3.5 w-3.5" />
              {submitting ? "Memproses..." : "Kirim untuk Moderasi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
