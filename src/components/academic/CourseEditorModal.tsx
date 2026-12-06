"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { FacultyCode } from "@/data/faculties";
import { validateCourseInput, type CustomCourseRecord } from "@/lib/contentStore";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { CloseIcon } from "@/components/ui/Icons";

interface CourseEditorModalProps {
  open: boolean;
  faculty: FacultyCode;
  initialCourse: {
    id?: string;
    semesterLabel: string;
    code: string;
    name: string;
    sks: number;
    description: string;
    driveUrl: string | null;
  } | null;
  onClose: () => void;
  onSave: (
    payload: Omit<CustomCourseRecord, "id" | "updatedBy"> & { id?: string },
  ) => Promise<{ ok: boolean; error?: string }>;
}

const SKS_OPTIONS: CustomSelectOption<string>[] = [1, 2, 3, 4, 5, 6].map((n) => ({
  value: String(n),
  label: `${n} SKS`,
}));

export function CourseEditorModal({
  open,
  faculty,
  initialCourse,
  onClose,
  onSave,
}: CourseEditorModalProps) {
  const [semesterLabel, setSemesterLabel] = useState("Semester 1 (TPB)");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [sks, setSks] = useState("3");
  const [description, setDescription] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sksOptions = useMemo(() => SKS_OPTIONS, []);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialCourse) {
      setSemesterLabel(initialCourse.semesterLabel || "Semester 1 (TPB)");
      setCode(initialCourse.code);
      setName(initialCourse.name);
      setSks(String(initialCourse.sks || 3));
      setDescription(initialCourse.description);
      setDriveUrl(initialCourse.driveUrl ?? "");
    } else {
      setSemesterLabel("Semester 1 (TPB)");
      setCode("");
      setName("");
      setSks("3");
      setDescription("");
      setDriveUrl("");
    }
  }, [open, initialCourse]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saving, onClose]);

  if (!open || typeof document === "undefined") return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const validation = validateCourseInput({
      faculty,
      semesterLabel,
      code,
      name,
      sks: Number(sks),
      description,
      driveUrl: driveUrl.trim() || null,
    });

    if (!validation.valid || !validation.data) {
      setError(validation.error ?? "Data mata kuliah belum valid.");
      return;
    }

    setSaving(true);
    try {
      const res = await onSave({
        id: initialCourse?.id,
        ...validation.data,
      });
      if (!res.ok) {
        setError(res.error ?? "Gagal menyimpan materi kuliah.");
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-editor-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (!saving) onClose();
        }}
        className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-backdrop-fade"
      />
      <div className="relative z-10 w-full max-w-lg rounded-[28px] bg-white border border-hairline shadow-window overflow-hidden animate-folder-spring">
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-hairline">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-diaBlue">
              PUSTAKA MATERI &bull; {faculty}
            </p>
            <h2 id="course-editor-title" className="mt-1 text-2xl font-light text-ink">
              {initialCourse ? `Edit ${initialCourse.code}` : `Tambah Materi ${faculty}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup modal materi"
            className="pressable inline-flex h-9 w-9 items-center justify-center rounded-full bg-canvas border border-hairline text-ink hover:border-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-canvas border border-[#C96442] px-4 py-3 text-xs sm:text-sm text-[#9B3B1E]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="course-code" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
                Kode Mata Kuliah
              </label>
              <input
                id="course-code"
                type="text"
                required
                maxLength={16}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Mis. TI2101"
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 font-mono text-sm uppercase focus:border-ink focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label id="course-sks-label" htmlFor="course-sks" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
                SKS
              </label>
              <CustomSelect
                id="course-sks"
                ariaLabelledBy="course-sks-label"
                value={sks}
                options={sksOptions}
                onChange={setSks}
                size="md"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="course-name" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
              Nama Mata Kuliah
            </label>
            <input
              id="course-name"
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mis. Pengantar Rekayasa Industri"
              className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="course-sem" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
              Semester / Jalur
            </label>
            <input
              id="course-sem"
              type="text"
              required
              maxLength={60}
              value={semesterLabel}
              onChange={(e) => setSemesterLabel(e.target.value)}
              placeholder="Mis. Semester 1 (TPB) atau Semester 3"
              className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="course-drive" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
              Tautan Folder Google Drive (Opsional)
            </label>
            <input
              id="course-drive"
              type="url"
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="course-desc" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
              Deskripsi Singkat
            </label>
            <textarea
              id="course-desc"
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkasan topik mata kuliah atau catatan dari kontributor..."
              className="w-full rounded-xl bg-canvas border border-hairline px-3.5 py-2.5 text-sm focus:border-ink focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="pressable rounded-full px-4 py-2 text-xs font-medium text-muted hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="pressable rounded-full bg-ink px-5 py-2.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Materi"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
