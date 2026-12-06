"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { CalculatorCourse, GradeLetter } from "@/lib/gpaCalculator";
import {
  calculateCourseGrade,
  calculateMinimumRequiredScore,
  createDefaultCourseGradeBreakdown,
  DEFAULT_GRADE_THRESHOLDS,
  TARGET_GRADE_ORDER,
  type AssessmentComponent,
  type CourseGradeBreakdown,
  type GradeThresholds,
  type TargetIndexGrade,
} from "@/lib/courseGradeCalculator";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { CheckIcon, CloseIcon, PlusIcon, TrashIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

export interface CourseGradeModalProps {
  open: boolean;
  course: CalculatorCourse | null;
  onClose: () => void;
  onSaveBreakdown: (
    courseId: string,
    breakdown: CourseGradeBreakdown,
    appliedGrade?: GradeLetter,
  ) => void;
}

export function CourseGradeModal({
  open,
  course,
  onClose,
  onSaveBreakdown,
}: CourseGradeModalProps) {
  const [draft, setDraft] = useState<CourseGradeBreakdown>(() =>
    createDefaultCourseGradeBreakdown(),
  );
  const [targetGrade, setTargetGrade] = useState<TargetIndexGrade>("A");
  const [targetMode, setTargetMode] = useState<string>("all-remaining");
  const [showThresholds, setShowThresholds] = useState(false);

  useEffect(() => {
    if (!open || !course) return;
    if (course.gradeBreakdown) {
      setDraft({
        components: course.gradeBreakdown.components.map((c) => ({ ...c })),
        thresholds: { ...course.gradeBreakdown.thresholds },
      });
    } else {
      setDraft(createDefaultCourseGradeBreakdown());
    }
    setTargetGrade("A");
    setTargetMode("all-remaining");
    setShowThresholds(false);
  }, [open, course]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const calc = useMemo(() => calculateCourseGrade(draft), [draft]);

  const simulation = useMemo(
    () => calculateMinimumRequiredScore(draft, targetGrade, targetMode),
    [draft, targetGrade, targetMode],
  );

  const targetGradeOptions = useMemo<CustomSelectOption<TargetIndexGrade>[]>(
    () =>
      TARGET_GRADE_ORDER.map((grade) => ({
        value: grade,
        label: `Indeks ${grade} (≥ ${draft.thresholds[grade]})`,
        triggerLabel: `Target ${grade} (≥ ${draft.thresholds[grade]})`,
      })),
    [draft.thresholds],
  );

  const targetComponentOptions = useMemo<CustomSelectOption<string>[]>(
    () => [
      {
        value: "all-remaining",
        label: "Semua komponen yang belum diisi nilainya",
        triggerLabel: "Semua komponen kosong",
      },
      ...draft.components.map((comp) => ({
        value: comp.id,
        label: `${comp.name || "Komponen"} (${comp.weight}%)`,
        triggerLabel: `${comp.name || "Komponen"} (${comp.weight}%)`,
      })),
    ],
    [draft.components],
  );

  if (!open || !course || typeof document === "undefined") {
    return null;
  }

  function updateComponent(
    id: string,
    patch: Partial<Pick<AssessmentComponent, "name" | "weight" | "score">>,
  ) {
    setDraft((prev) => ({
      ...prev,
      components: prev.components.map((c) =>
        c.id === id ? { ...c, ...patch } : c,
      ),
    }));
  }

  function addComponent() {
    const newId = `comp-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 5)}`;
    setDraft((prev) => ({
      ...prev,
      components: [
        ...prev.components,
        {
          id: newId,
          name: `Komponen ${prev.components.length + 1}`,
          weight: 0,
          score: null,
        },
      ],
    }));
  }

  function removeComponent(id: string) {
    if (draft.components.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      components: prev.components.filter((c) => c.id !== id),
    }));
    if (targetMode === id) {
      setTargetMode("all-remaining");
    }
  }

  function updateThreshold(key: keyof GradeThresholds, rawValue: string) {
    const num = Number.parseFloat(rawValue);
    setDraft((prev) => ({
      ...prev,
      thresholds: {
        ...prev.thresholds,
        [key]: Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 0,
      },
    }));
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-grade-modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-backdrop-fade"
      />

      <div className="relative z-10 w-full max-w-2xl rounded-[28px] bg-white border border-hairline shadow-window overflow-hidden animate-folder-spring">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-hairline">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {course.code ? (
                <span className="rounded-md bg-canvas border border-hairline px-2 py-0.5 font-mono text-[11px] text-muted">
                  {course.code}
                </span>
              ) : null}
              <span className="font-mono text-[11px] text-subtle tabular-nums">
                {course.sks} SKS &bull; Rincian Penilaian
              </span>
            </div>
            <h2
              id="course-grade-modal-title"
              className="mt-1.5 text-xl sm:text-2xl font-light text-ink truncate"
            >
              {course.name || "Mata Kuliah"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kalkulator nilai mata kuliah"
            className="pressable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas border border-hairline text-ink hover:border-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Body Scrollable */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {/* Ringkasan Nilai Akhir & Indeks */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-ink text-white p-4 flex flex-col justify-between gap-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-white/70">
                Indeks Otomatis
              </span>
              <p
                data-testid="course-modal-letter"
                className="text-3xl font-light tracking-tight tabular-nums"
              >
                {calc.letterGrade ?? "-"}
              </p>
            </div>

            <div className="rounded-2xl bg-canvas border border-hairline p-4 flex flex-col justify-between gap-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                Nilai Akhir (0–100)
              </span>
              <p
                data-testid="course-modal-score"
                className="text-3xl font-light tracking-tight text-ink tabular-nums"
              >
                {calc.finalScore !== null ? calc.finalScore.toFixed(2) : "-"}
              </p>
            </div>

            <div className="rounded-2xl bg-canvas border border-hairline p-4 flex flex-col justify-between gap-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                Total Bobot
              </span>
              <div className="flex items-baseline gap-2">
                <p
                  className={cn(
                    "text-2xl font-light tracking-tight tabular-nums",
                    calc.isWeightComplete ? "text-ink" : "text-[#9B3B1E]",
                  )}
                >
                  {calc.totalWeight}%
                </p>
                <span className="text-[11px] text-muted">
                  {calc.isWeightComplete
                    ? "Pas 100%"
                    : calc.totalWeight < 100
                      ? `Kurang ${(100 - calc.totalWeight).toFixed(0)}%`
                      : `Lebih ${(calc.totalWeight - 100).toFixed(0)}%`}
                </span>
              </div>
            </div>
          </div>

          {/* Daftar Komponen Penilaian */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium text-ink">
                  Komponen Penilaian
                </h3>
                <p className="text-xs text-muted">
                  Kosongkan kolom nilai jika hasil komponen tersebut belum keluar.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDraft(createDefaultCourseGradeBreakdown())}
                  className="pressable rounded-full border border-hairline bg-white px-3 py-1.5 text-xs text-muted hover:border-ink hover:text-ink"
                >
                  Reset Standar
                </button>
                <button
                  type="button"
                  onClick={addComponent}
                  className="pressable inline-flex items-center gap-1 rounded-full bg-canvas border border-hairline px-3.5 py-1.5 text-xs font-medium text-ink hover:border-ink"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  Tambah Komponen
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-hairline overflow-hidden bg-white">
              <div className="hidden sm:grid sm:grid-cols-12 gap-2 bg-canvas border-b border-hairline px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-wider text-subtle">
                <span className="col-span-5">Komponen</span>
                <span className="col-span-3">Bobot (%)</span>
                <span className="col-span-3">Nilai (0–100)</span>
                <span className="col-span-1 text-right">Hapus</span>
              </div>

              <div className="divide-y divide-hairline">
                {draft.components.map((comp, idx) => (
                  <div
                    key={comp.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-2 items-center p-3 sm:px-3.5 sm:py-2.5"
                  >
                    <div className="sm:col-span-5">
                      <label className="sr-only" htmlFor={`comp-name-${comp.id}`}>
                        Nama komponen {idx + 1}
                      </label>
                      <input
                        id={`comp-name-${comp.id}`}
                        type="text"
                        maxLength={48}
                        value={comp.name}
                        onChange={(e) =>
                          updateComponent(comp.id, { name: e.target.value })
                        }
                        placeholder="Nama komponen..."
                        className="h-9 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:contents gap-2">
                      <div className="sm:col-span-3 relative">
                        <label className="sr-only" htmlFor={`comp-weight-${comp.id}`}>
                          Bobot persen {comp.name}
                        </label>
                        <input
                          id={`comp-weight-${comp.id}`}
                          type="number"
                          min={0}
                          max={100}
                          step="any"
                          value={Number.isFinite(comp.weight) ? comp.weight : 0}
                          onChange={(e) => {
                            const val = Number.parseFloat(e.target.value);
                            updateComponent(comp.id, {
                              weight: Number.isFinite(val)
                                ? Math.max(0, Math.min(100, val))
                                : 0,
                            });
                          }}
                          className="h-9 w-full rounded-xl bg-canvas border border-hairline pl-3 pr-7 text-sm font-mono tabular-nums text-ink focus:border-ink focus:bg-white focus:outline-none"
                        />
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-subtle">
                          %
                        </span>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="sr-only" htmlFor={`comp-score-${comp.id}`}>
                          Nilai {comp.name}
                        </label>
                        <input
                          id={`comp-score-${comp.id}`}
                          type="number"
                          min={0}
                          max={100}
                          step="any"
                          value={comp.score === null ? "" : comp.score}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            if (raw === "") {
                              updateComponent(comp.id, { score: null });
                              return;
                            }
                            const val = Number.parseFloat(raw);
                            if (Number.isFinite(val)) {
                              updateComponent(comp.id, {
                                score: Math.max(0, Math.min(100, val)),
                              });
                            }
                          }}
                          placeholder="Belum ada"
                          className="h-9 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm font-mono tabular-nums text-ink placeholder:text-subtle placeholder:font-sans focus:border-ink focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        disabled={draft.components.length <= 1}
                        onClick={() => removeComponent(comp.id)}
                        aria-label={`Hapus komponen ${comp.name}`}
                        className="pressable inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle hover:bg-canvas hover:text-[#b91c1c] disabled:opacity-30"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Simulasi Nilai Minimal untuk Target Indeks */}
          <div className="rounded-2xl bg-canvas border border-hairline p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium text-ink">
                  Simulasi Nilai Minimal Target Indeks
                </h3>
                <p className="text-xs text-muted">
                  Hitung skor minimal yang perlu dicapai agar memenuhi syarat indeks target.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowThresholds((prev) => !prev)}
                className="text-xs font-medium text-diaBlue hover:underline"
              >
                {showThresholds
                  ? "Tutup Batas Nilai"
                  : "Atur Syarat Nilai Indeks"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-subtle">
                  Target Indeks
                </span>
                <CustomSelect
                  ariaLabel="Pilih target indeks nilai"
                  value={targetGrade}
                  options={targetGradeOptions}
                  onChange={setTargetGrade}
                  size="sm"
                  triggerClassName="h-10 rounded-xl bg-white"
                />
              </div>

              <div className="space-y-1">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-subtle">
                  Komponen yang Dihitung
                </span>
                <CustomSelect
                  ariaLabel="Pilih komponen target"
                  value={targetMode}
                  options={targetComponentOptions}
                  onChange={setTargetMode}
                  size="sm"
                  menuMinWidth={240}
                  triggerClassName="h-10 rounded-xl bg-white"
                />
              </div>
            </div>

            <div
              data-testid="min-score-result"
              className="rounded-xl bg-white border border-hairline px-4 py-3 text-xs sm:text-sm"
            >
              {simulation.status === "already-achieved" ? (
                <p className="text-[#166534] font-medium">
                  Target indeks {simulation.targetGrade} (≥ {simulation.targetThreshold}) sudah
                  tercapai dari nilai yang ada saat ini.
                </p>
              ) : simulation.status === "achievable" && simulation.requiredScore !== null ? (
                <p className="text-ink">
                  Dibutuhkan minimal nilai{" "}
                  <strong className="font-mono text-base tabular-nums text-diaBlue">
                    {simulation.requiredScore.toFixed(2)}
                  </strong>{" "}
                  pada komponen terpilih (bobot{" "}
                  <span className="font-mono tabular-nums">{simulation.targetWeight}%</span>) untuk
                  mencapai indeks <strong>{simulation.targetGrade}</strong>.
                </p>
              ) : simulation.status === "impossible" && simulation.requiredScore !== null ? (
                <p className="text-[#9B3B1E]">
                  Butuh rata-rata{" "}
                  <strong className="font-mono tabular-nums">
                    {simulation.requiredScore.toFixed(2)}
                  </strong>{" "}
                  (&gt; 100), sehingga target <strong>{simulation.targetGrade}</strong> belum bisa
                  tercapai hanya dari komponen tersebut.
                </p>
              ) : (
                <p className="text-muted">
                  Tidak ada bobot kosong pada pilihan komponen tersebut. Pilih komponen spesifik
                  atau kosongkan nilai yang belum keluar.
                </p>
              )}
            </div>

            {/* Kustomisasi Syarat Batas Nilai Indeks */}
            {showThresholds ? (
              <div className="pt-3 border-t border-hairline space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                    Batas Minimal Nilai Angka per Indeks
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        thresholds: { ...DEFAULT_GRADE_THRESHOLDS },
                      }))
                    }
                    className="text-[11px] text-muted hover:text-ink underline"
                  >
                    Reset Default
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {TARGET_GRADE_ORDER.map((grade) => (
                    <div key={grade} className="space-y-1">
                      <label
                        htmlFor={`threshold-${grade}`}
                        className="block font-mono text-[11px] font-medium text-ink text-center"
                      >
                        {grade} ≥
                      </label>
                      <input
                        id={`threshold-${grade}`}
                        type="number"
                        min={0}
                        max={100}
                        step="any"
                        value={draft.thresholds[grade]}
                        onChange={(e) => updateThreshold(grade, e.target.value)}
                        className="h-9 w-full rounded-xl bg-white border border-hairline px-2 text-center text-xs font-mono tabular-nums text-ink focus:border-ink focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 sm:px-6 py-4 border-t border-hairline bg-canvas">
          <button
            type="button"
            onClick={onClose}
            className="pressable rounded-full bg-white border border-hairline px-4 py-2 text-xs sm:text-sm font-medium text-muted hover:text-ink"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSaveBreakdown(course.id, draft)}
            className="pressable rounded-full bg-white border border-ink px-4 py-2 text-xs sm:text-sm font-medium text-ink hover:bg-neutral-50"
          >
            Simpan Rincian
          </button>
          {calc.letterGrade ? (
            <button
              type="button"
              onClick={() => onSaveBreakdown(course.id, draft, calc.letterGrade!)}
              className="pressable inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-neutral-800"
            >
              <CheckIcon className="h-3.5 w-3.5" />
              <span>Terapkan Indeks {calc.letterGrade}</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
