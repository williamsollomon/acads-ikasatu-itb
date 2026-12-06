"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  FACULTY_PROGRAM_OPTIONS,
  type FacultyInfo,
  type StudyProgram,
} from "@/data/faculties";
import {
  validateFacultyProfileInput,
  type FacultyOverrideRecord,
} from "@/lib/contentStore";
import { CloseIcon, PlusIcon, TrashIcon } from "@/components/ui/Icons";

interface FacultyEditorModalProps {
  open: boolean;
  faculty: FacultyInfo;
  onClose: () => void;
  onSave: (
    override: FacultyOverrideRecord,
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function FacultyEditorModal({
  open,
  faculty,
  onClose,
  onSave,
}: FacultyEditorModalProps) {
  const [fullName, setFullName] = useState(faculty.fullName);
  const [description, setDescription] = useState(faculty.description ?? "");
  const [officialUrl, setOfficialUrl] = useState(faculty.officialUrl ?? "");
  const [programs, setPrograms] = useState<StudyProgram[]>(faculty.programs);
  const [newProgName, setNewProgName] = useState("");
  const [newProgUrl, setNewProgUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFullName(faculty.fullName);
    setDescription(faculty.description ?? "");
    setOfficialUrl(faculty.officialUrl ?? "");
    setPrograms(faculty.programs.map((p) => ({ ...p })));
    setNewProgName("");
    setNewProgUrl("");
  }, [open, faculty]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saving, onClose]);

  if (!open || typeof document === "undefined") return null;

  const suggestedPrograms = FACULTY_PROGRAM_OPTIONS[faculty.code] ?? [];

  function handleAddProgram(presetName?: string) {
    const cleanName = (presetName ?? newProgName).trim();
    if (!cleanName) return;
    if (programs.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
      return;
    }
    const cleanUrl = newProgUrl.trim() || "https://itb.ac.id/";
    setPrograms((prev) => [...prev, { name: cleanName, officialUrl: cleanUrl }]);
    if (!presetName) {
      setNewProgName("");
      setNewProgUrl("");
    }
  }

  function handleRemoveProgram(index: number) {
    setPrograms((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const validation = validateFacultyProfileInput({
      faculty: faculty.code,
      fullName,
      description: description.trim() || null,
      officialUrl: officialUrl.trim() || null,
      programs,
    });

    if (!validation.valid || !validation.data) {
      setError(validation.error ?? "Data pengenalan fakultas belum valid.");
      return;
    }

    setSaving(true);
    try {
      const res = await onSave(validation.data);
      if (!res.ok) {
        setError(res.error ?? "Gagal menyimpan pengenalan fakultas.");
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
      aria-labelledby="faculty-editor-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (!saving) onClose();
        }}
        className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-backdrop-fade"
      />
      <div className="relative z-10 w-full max-w-2xl rounded-[28px] bg-white border border-hairline shadow-window overflow-hidden animate-folder-spring">
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-hairline">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-diaBlue">
              PENGENALAN FAKULTAS &amp; PRODI &bull; {faculty.code}
            </p>
            <h2 id="faculty-editor-title" className="mt-1 text-2xl font-light text-ink">
              Edit Info {faculty.code}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup modal pengenalan fakultas"
            className="pressable inline-flex h-9 w-9 items-center justify-center rounded-full bg-canvas border border-hairline text-ink hover:border-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-canvas border border-[#C96442] px-4 py-3 text-xs sm:text-sm text-[#9B3B1E]"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="fac-fullname" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
              Nama Lengkap Fakultas / Sekolah
            </label>
            <input
              id="fac-fullname"
              type="text"
              required
              maxLength={140}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fac-desc" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
              Deskripsi Pengenalan
            </label>
            <textarea
              id="fac-desc"
              rows={3}
              maxLength={800}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tuliskan pengenalan singkat mengenai karakter, fokus keilmuan, dan jalur penjurusan fakultas ini..."
              className="w-full rounded-xl bg-canvas border border-hairline px-3.5 py-2.5 text-sm focus:border-ink focus:outline-none resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fac-url" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
              Tautan Resmi ITB Fakultas (Opsional)
            </label>
            <input
              id="fac-url"
              type="url"
              value={officialUrl}
              onChange={(e) => setOfficialUrl(e.target.value)}
              placeholder="https://itb.ac.id/..."
              className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm focus:border-ink focus:outline-none"
            />
          </div>

          {/* Builder Daftar Program Studi */}
          <div className="space-y-3 pt-2 border-t border-hairline">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Daftar Program Studi ({programs.length})
              </p>
              {suggestedPrograms.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {suggestedPrograms.map((sug) => {
                    const added = programs.some(
                      (p) => p.name.toLowerCase() === sug.toLowerCase(),
                    );
                    if (added) return null;
                    return (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => handleAddProgram(sug)}
                        className="pressable rounded-full bg-canvas border border-hairline px-2.5 py-0.5 text-[11px] text-muted hover:border-ink hover:text-ink"
                      >
                        + {sug}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {programs.length > 0 && (
              <div className="space-y-2">
                {programs.map((prog, idx) => (
                  <div
                    key={`${prog.name}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl bg-canvas border border-hairline p-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{prog.name}</p>
                      <input
                        type="url"
                        value={prog.officialUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPrograms((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, officialUrl: val } : item,
                            ),
                          );
                        }}
                        placeholder="https://itb.ac.id/..."
                        className="mt-1 h-8 w-full rounded-lg bg-white border border-hairline px-2.5 font-mono text-[11px] text-muted focus:border-ink focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveProgram(idx)}
                      aria-label={`Hapus ${prog.name}`}
                      className="pressable self-end sm:self-center inline-flex h-8 w-8 items-center justify-center rounded-full text-[#9B3B1E] hover:bg-white"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newProgName}
                onChange={(e) => setNewProgName(e.target.value)}
                placeholder="Nama program studi..."
                className="h-10 flex-1 rounded-xl bg-canvas border border-hairline px-3 text-xs focus:border-ink focus:outline-none"
              />
              <input
                type="url"
                value={newProgUrl}
                onChange={(e) => setNewProgUrl(e.target.value)}
                placeholder="URL resmi (opsional)"
                className="h-10 flex-1 rounded-xl bg-canvas border border-hairline px-3 text-xs focus:border-ink focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddProgram()}
                className="pressable inline-flex h-10 items-center justify-center gap-1 rounded-full bg-canvas border border-hairline px-4 text-xs font-medium text-ink hover:border-ink shrink-0"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Tambah Prodi
              </button>
            </div>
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
              {saving ? "Menyimpan..." : "Simpan Pengenalan"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
