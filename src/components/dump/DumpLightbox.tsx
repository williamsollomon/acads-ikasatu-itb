"use client";

import { useEffect, useState } from "react";
import { formatDumpDate, type DumpPhotoItem } from "@/lib/dump";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  FlagIcon,
} from "@/components/ui/Icons";

interface DumpLightboxProps {
  photos: DumpPhotoItem[];
  activeId: string | null;
  configured: boolean;
  onClose: () => void;
  onSelectId: (id: string) => void;
}

export function DumpLightbox({
  photos,
  activeId,
  configured,
  onClose,
  onSelectId,
}: DumpLightboxProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportState, setReportState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  const activeIndex = photos.findIndex((p) => p.id === activeId);
  const photo = activeIndex >= 0 ? photos[activeIndex] : null;

  useEffect(() => {
    setReportOpen(false);
    setReportReason("");
    setReportState("idle");
    setReportFeedback(null);
  }, [activeId]);

  useEffect(() => {
    if (!photo) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft" && photos.length > 1) {
        const prev = (activeIndex - 1 + photos.length) % photos.length;
        onSelectId(photos[prev].id);
      } else if (event.key === "ArrowRight" && photos.length > 1) {
        const next = (activeIndex + 1) % photos.length;
        onSelectId(photos[next].id);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [photo, activeIndex, photos, onClose, onSelectId]);

  if (!photo) return null;

  const handlePrev = () => {
    if (photos.length <= 1) return;
    onSelectId(photos[(activeIndex - 1 + photos.length) % photos.length].id);
  };

  const handleNext = () => {
    if (photos.length <= 1) return;
    onSelectId(photos[(activeIndex + 1) % photos.length].id);
  };

  const handleReportSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setReportFeedback(null);

    if (photo.isSample || !configured) {
      setReportState("error");
      setReportFeedback(
        "Ini adalah foto [Contoh] lokal. Fitur laporan aktif untuk foto kiriman di Supabase.",
      );
      return;
    }

    const trimmed = reportReason.trim();
    if (trimmed.length < 3) {
      setReportState("error");
      setReportFeedback("Tuliskan alasan singkat minimal 3 karakter.");
      return;
    }

    setReportState("sending");
    try {
      const response = await fetch("/api/dump/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId: photo.id, reason: trimmed }),
      });
      const payload = (await response.json()) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        setReportState("error");
        setReportFeedback(payload.error ?? "Gagal mengirim laporan.");
        return;
      }
      setReportState("done");
      setReportFeedback(payload.message ?? "Laporan diterima.");
      setReportReason("");
    } catch {
      setReportState("error");
      setReportFeedback("Gagal menghubungi server.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau foto diperbesar"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-[#141311]/80 backdrop-blur-sm animate-backdrop-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl rounded-2xl bg-[#F5F2EB] border border-[#DDD7C9] shadow-window overflow-hidden animate-folder-spring">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#E5E0D5]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7A756B] tabular-nums">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(photos.length).padStart(2, "0")}
            </span>
            <span className="h-3 w-px bg-[#D9D2C4]" aria-hidden="true" />
            <span className="text-xs text-[#4A463F] truncate">
              {formatDumpDate(photo.createdAt)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReportOpen((prev) => !prev)}
              className="pressable inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E2DDD2] px-3 py-1.5 text-xs font-medium text-[#5C574E] hover:border-[#171614] hover:text-[#171614]"
            >
              <FlagIcon className="h-3.5 w-3.5" />
              Laporkan
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup lightbox"
              className="pressable inline-flex h-8 w-8 items-center justify-center rounded-full bg-white border border-[#E2DDD2] text-[#171614] hover:border-[#171614]"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="relative bg-white flex items-center justify-center min-h-[300px] max-h-[68vh] p-4 sm:p-8">
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Foto sebelumnya"
                className="pressable absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F2EB] border border-[#DDD7C9] text-[#171614] hover:bg-[#171614] hover:text-[#F5F2EB]"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Foto berikutnya"
                className="pressable absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F2EB] border border-[#DDD7C9] text-[#171614] hover:bg-[#171614] hover:text-[#F5F2EB]"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </>
          )}

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.imageUrl}
            alt={photo.caption ?? `Foto kiriman tanggal ${formatDumpDate(photo.createdAt)}`}
            className="max-h-[60vh] max-w-full w-auto h-auto object-contain rounded-sm border border-[#ECE8DF]"
          />
        </div>

        <div className="px-5 py-4 border-t border-[#E5E0D5] bg-[#F5F2EB] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <p className="text-sm leading-relaxed text-[#171614]">
              {photo.caption ?? "Tanpa keterangan tambahan."}
            </p>
            <span className="font-mono text-[11px] text-[#7A756B] shrink-0">
              {formatDumpDate(photo.createdAt)}
            </span>
          </div>

          {reportOpen && (
            <form
              onSubmit={handleReportSubmit}
              className="rounded-xl bg-white border border-[#E2DDD2] p-3.5 space-y-2.5"
            >
              <label
                htmlFor="dump-report-reason"
                className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[#6B665D]"
              >
                Laporkan Foto Ini ke Admin
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="dump-report-reason"
                  type="text"
                  maxLength={240}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Contoh: foto tanpa izin, tidak pantas, atau bukan dokumentasi kampus"
                  className="flex-1 rounded-lg border border-[#DED8CB] bg-[#FAF8F4] px-3 py-2 text-xs text-[#171614] placeholder:text-[#9A9488] focus:border-[#171614] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={reportState === "sending"}
                  className="pressable rounded-lg bg-[#171614] px-4 py-2 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29] disabled:opacity-50 shrink-0"
                >
                  {reportState === "sending" ? "Mengirim..." : "Kirim Laporan"}
                </button>
              </div>
              {reportFeedback && (
                <p
                  className={`text-xs ${
                    reportState === "error" ? "text-[#9B3B1E]" : "text-[#2A5C3B]"
                  }`}
                >
                  {reportFeedback}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
