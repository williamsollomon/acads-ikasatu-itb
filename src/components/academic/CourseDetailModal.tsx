"use client";

import { useEffect, useRef } from "react";
import type { CourseItem } from "@/data/courses";
import { isPlaceholderDriveUrl } from "@/data/courses";
import type { FacultyCode } from "@/data/faculties";
import { EditIcon, ExternalArrowIcon, TrashIcon } from "@/components/ui/Icons";

export interface CourseDetailModalProps {
  course: CourseItem | null;
  faculty: FacultyCode;
  driveUrl: string | null;
  originPercent: { x: number; y: number };
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onClose: () => void;
}

export function CourseDetailModal({
  course,
  faculty,
  driveUrl,
  originPercent,
  canEdit = false,
  canDelete = false,
  onEdit,
  onDelete,
  onClose,
}: CourseDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!course) return;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [course, onClose]);

  if (!course) return null;

  const isPlaceholder = isPlaceholderDriveUrl(driveUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-backdrop-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
    >
      {/* Latar redup & blur sesuai spesifikasi 5.2 */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/25 backdrop-blur-md"
      />

      {/* Panel Detail dengan Animasi Spring berjangkar ke lokasi folder */}
      <div
        className="relative z-10 w-full max-w-lg rounded-[28px] bg-white border border-hairline p-6 sm:p-8 shadow-window animate-folder-spring"
        style={{
          transformOrigin: `${originPercent.x}% ${originPercent.y}%`,
        }}
      >
        {/* Header Panel */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-canvas border border-hairline px-3 py-1 font-mono text-xs font-medium text-ink">
              {course.code}
            </span>
            <span className="inline-flex items-center rounded-full bg-canvas border border-hairline px-3 py-1 font-mono text-xs font-medium text-diaBlue tabular-nums">
              {course.sks} SKS
            </span>
            <span className="inline-flex items-center rounded-full bg-canvas border border-hairline px-3 py-1 font-mono text-[11px] text-subtle">
              {faculty}
            </span>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail mata kuliah"
            className="pressable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas border border-hairline text-ink hover:border-neutral-300"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <path
                d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Judul & Semester */}
        <div className="mt-5 space-y-3">
          <h3
            id="course-modal-title"
            className="text-2xl sm:text-3xl font-light tracking-[-0.03em] leading-tight text-ink"
          >
            {course.name}
          </h3>

          <div className="flex flex-wrap gap-1.5">
            {course.semester.map((sem) => (
              <span
                key={sem}
                className="rounded-full bg-canvas px-2.5 py-1 text-xs text-muted border border-hairline"
              >
                {sem}
              </span>
            ))}
          </div>
        </div>

        {/* Deskripsi Mata Kuliah */}
        <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-muted">
          {course.description}
        </p>

        {/* Aksi Google Drive atau Keterangan Tanpa Folder */}
        <div className="mt-7 pt-6 border-t border-hairline space-y-3">
          {course.hasDriveFolder && driveUrl ? (
            <div className="space-y-3">
              <a
                href={driveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pressable inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-white hover:bg-neutral-800"
              >
                <span>Buka di Google Drive</span>
                <ExternalArrowIcon />
              </a>
              {isPlaceholder ? (
                <p className="text-center font-mono text-[11px] text-subtle">
                  Tautan Drive masih placeholder — perbarui lewat tombol Edit Materi atau src/data/courses.ts
                </p>
              ) : null}
            </div>
          ) : (
            <div className="rounded-2xl bg-canvas border border-hairline px-4 py-3.5 text-sm text-muted">
              Mata kuliah ini tidak memiliki folder Google Drive.
            </div>
          )}

          {canEdit ? (
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onEdit}
                className="pressable inline-flex items-center gap-1.5 rounded-full bg-canvas border border-hairline px-4 py-2 text-xs font-medium text-ink hover:border-ink"
              >
                <EditIcon className="h-3.5 w-3.5" />
                Edit Materi / Link Drive
              </button>
              {canDelete && onDelete ? (
                <button
                  type="button"
                  onClick={onDelete}
                  className="pressable inline-flex items-center gap-1.5 rounded-full border border-hairline px-3.5 py-2 text-xs font-medium text-[#9B3B1E] hover:bg-canvas"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  Hapus Materi
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
