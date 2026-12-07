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
import { CheckIcon, CloseIcon, PlusIcon, UploadIcon } from "@/components/ui/Icons";

interface DumpUploadModalProps {
  open: boolean;
  configured: boolean;
  onClose: () => void;
  onDemoUpload?: (photo: DumpPhotoItem) => void;
  onUploadSuccess?: () => void;
}

interface QueuedDumpFile {
  id: string;
  file: File;
  previewUrl: string;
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
  onUploadSuccess,
}: DumpUploadModalProps) {
  const { user } = useAuth();
  const [queuedFiles, setQueuedFiles] = useState<QueuedDumpFile[]>([]);
  const [caption, setCaption] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const queuedRef = useRef<QueuedDumpFile[]>(queuedFiles);
  queuedRef.current = queuedFiles;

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
      for (const item of queuedRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  if (!open) return null;

  const totalBytes = queuedFiles.reduce((acc, item) => acc + item.file.size, 0);

  const handleFilesSelected = (fileList: FileList | null) => {
    setError(null);
    setSuccessMessage(null);
    if (!fileList || fileList.length === 0) return;

    const existingKeys = new Set(
      queuedFiles.map(
        (item) => `${item.file.name}:${item.file.size}:${item.file.lastModified}`,
      ),
    );
    const additions: QueuedDumpFile[] = [];
    const skippedReasons: string[] = [];

    for (const file of Array.from(fileList)) {
      const key = `${file.name}:${file.size}:${file.lastModified}`;
      if (existingKeys.has(key)) continue;

      if (!(DUMP_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
        skippedReasons.push(`${file.name} (bukan JPG/PNG/WebP)`);
        continue;
      }

      if (file.size > DUMP_MAX_FILE_BYTES) {
        skippedReasons.push(`${file.name} (> 10 MB)`);
        continue;
      }

      existingKeys.add(key);
      additions.push({
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (additions.length > 0) {
      setQueuedFiles((prev) => [...prev, ...additions]);
    }

    if (skippedReasons.length > 0) {
      setError(`Sebagian file dilewati: ${skippedReasons.join(", ")}.`);
    }
  };

  const removeQueuedFile = (id: string) => {
    setQueuedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const clearAllQueuedFiles = () => {
    for (const item of queuedFiles) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setQueuedFiles([]);
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (queuedFiles.length === 0) {
      setError("Pilih minimal 1 foto terlebih dahulu.");
      return;
    }

    for (const item of queuedFiles) {
      const validation = validateUploadMetadata({
        mimeType: item.file.type,
        sizeBytes: item.file.size,
        caption,
        consent,
      });
      if (!validation.valid) {
        setError(validation.error ?? "Data unggahan belum lengkap.");
        return;
      }
    }

    if (!configured) {
      if (!user || !onDemoUpload) {
        setError("Masuk terlebih dahulu untuk mengunggah foto.");
        return;
      }
      setSubmitting(true);
      setUploadProgress({ done: 0, total: queuedFiles.length });
      try {
        const cleanCaption = caption.trim() || null;
        for (let idx = 0; idx < queuedFiles.length; idx += 1) {
          const item = queuedFiles[idx];
          const newPhoto = await fileToDemoDumpItem(
            item.file,
            cleanCaption,
            user.id,
          );
          onDemoUpload(newPhoto);
          URL.revokeObjectURL(item.previewUrl);
          setUploadProgress({ done: idx + 1, total: queuedFiles.length });
        }
        const uploadedCount = queuedFiles.length;
        setQueuedFiles([]);
        setCaption("");
        setConsent(false);
        setSuccessMessage(
          uploadedCount > 1
            ? `${uploadedCount} foto berhasil ditambahkan ke kanvas.`
            : "Foto berhasil ditambahkan ke kanvas.",
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal memproses foto lokal.",
        );
      } finally {
        setUploadProgress(null);
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    const total = queuedFiles.length;
    setUploadProgress({ done: 0, total });

    const failedItems: QueuedDumpFile[] = [];
    let successCount = 0;
    let firstErrorMessage: string | null = null;

    try {
      for (let idx = 0; idx < queuedFiles.length; idx += 1) {
        const item = queuedFiles[idx];
        try {
          const compressed = await compressImageInBrowser(item.file);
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
            failedItems.push(item);
            if (!firstErrorMessage) {
              firstErrorMessage = payload.error ?? `Gagal mengunggah ${item.file.name}.`;
            }
          } else {
            successCount += 1;
            URL.revokeObjectURL(item.previewUrl);
          }
        } catch {
          failedItems.push(item);
          if (!firstErrorMessage) {
            firstErrorMessage = `Gagal terhubung ke server saat mengunggah ${item.file.name}.`;
          }
        }
        setUploadProgress({ done: idx + 1, total });
      }

      setQueuedFiles(failedItems);

      if (successCount > 0) {
        onUploadSuccess?.();
        setSuccessMessage(
          successCount > 1
            ? `${successCount} foto berhasil diunggah dan langsung tampil di kanvas Dump!`
            : "Foto berhasil diunggah dan langsung tampil di kanvas Dump!",
        );
      }

      if (failedItems.length === 0) {
        setCaption("");
        setConsent(false);
      } else if (firstErrorMessage) {
        setError(firstErrorMessage);
      }
    } finally {
      setUploadProgress(null);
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
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="dump-file-input"
                className="block text-xs font-mono uppercase tracking-[0.14em] text-[#6B665D]"
              >
                Pilih Foto (Bisa Banyak • Maks 10 MB/file)
              </label>
              {queuedFiles.length > 0 ? (
                <span className="font-mono text-[11px] text-[#7A756B] tabular-nums">
                  {queuedFiles.length} foto • {formatBytes(totalBytes)}
                </span>
              ) : null}
            </div>
            <input
              ref={inputRef}
              id="dump-file-input"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = "";
              }}
            />

            {queuedFiles.length > 0 ? (
              <div className="rounded-xl border border-[#DFD9CC] bg-white p-3.5 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {queuedFiles.map((item) => (
                    <div
                      key={item.id}
                      className="relative group rounded-lg overflow-hidden border border-[#E6E1D6] bg-[#F5F2EB]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="h-24 w-full object-cover"
                      />
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => removeQueuedFile(item.id)}
                        aria-label={`Hapus ${item.file.name}`}
                        className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#171614]/85 text-[#F5F2EB] hover:bg-[#171614] disabled:opacity-40"
                      >
                        <CloseIcon className="h-3 w-3" />
                      </button>
                      <div className="px-2 py-1 bg-white/95 border-t border-[#E6E1D6]">
                        <p className="truncate text-[10px] font-medium text-[#171614]">
                          {item.file.name}
                        </p>
                        <p className="font-mono text-[9px] text-[#757067] tabular-nums">
                          {formatBytes(item.file.size)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#ECE7DC]">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => inputRef.current?.click()}
                    className="pressable inline-flex items-center gap-1.5 rounded-full bg-[#F5F2EB] border border-[#DED8CB] px-3.5 py-1.5 text-xs font-medium text-[#171614] hover:border-[#171614] disabled:opacity-50"
                  >
                    <PlusIcon className="h-3 w-3" />
                    Tambah foto
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={clearAllQueuedFiles}
                    className="text-xs text-[#7A756B] hover:text-[#9B3B1E] underline underline-offset-4 disabled:opacity-50"
                  >
                    Hapus semua
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="w-full rounded-xl border border-dashed border-[#C7C0B2] bg-white hover:border-[#171614] transition-colors p-4 text-left"
              >
                <div className="py-5 flex flex-col items-center justify-center text-center">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F2EB] border border-[#E5E0D5] text-[#171614]">
                    <UploadIcon className="h-4 w-4" />
                  </span>
                  <p className="mt-3 text-sm font-medium text-[#171614]">
                    Klik untuk memilih 1 atau banyak foto sekaligus
                  </p>
                  <p className="mt-1 text-xs text-[#757067]">
                    Dikompres &amp; metadata EXIF/GPS otomatis dihapus oleh server
                  </p>
                </div>
              </button>
            )}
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
            Tanggal unggah dicatat otomatis oleh server. Foto yang diunggah akan langsung tampil
            di kanvas Dump.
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
              disabled={submitting || queuedFiles.length === 0}
              className="pressable inline-flex items-center gap-2 rounded-full bg-[#171614] px-5 py-2.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29] disabled:opacity-50"
            >
              <UploadIcon className="h-3.5 w-3.5" />
              {submitting
                ? uploadProgress
                  ? `Mengunggah ${uploadProgress.done} / ${uploadProgress.total}...`
                  : "Memproses..."
                : queuedFiles.length > 1
                ? `Unggah ${queuedFiles.length} Foto ke Dump`
                : "Unggah ke Dump"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
