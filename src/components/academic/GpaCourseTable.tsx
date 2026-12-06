"use client";

import { useState } from "react";
import { calculateCourseGrade } from "@/lib/courseGradeCalculator";
import type { CalculatorCourse, GradeLetter } from "@/lib/gpaCalculator";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { EditIcon, PlusIcon, TrashIcon } from "@/components/ui/Icons";

export interface GpaCourseTableProps {
  semesterName: string;
  courses: readonly CalculatorCourse[];
  sksSelectOptions: readonly CustomSelectOption<string>[];
  gradeSelectOptions: readonly CustomSelectOption<GradeLetter>[];
  onAddCourse: () => void;
  onUpdateCourse: (
    courseId: string,
    patch: { name?: string; sks?: number; grade?: GradeLetter }
  ) => void;
  onOpenGradeModal: (courseId: string) => void;
  onRemoveCourse: (courseId: string) => void;
}

export function GpaCourseTable({
  semesterName,
  courses,
  sksSelectOptions,
  gradeSelectOptions,
  onAddCourse,
  onUpdateCourse,
  onOpenGradeModal,
  onRemoveCourse,
}: GpaCourseTableProps) {
  const [renamingCourseId, setRenamingCourseId] = useState<string | null>(null);
  if (courses.length === 0) {
    return (
      <div className="rounded-2xl bg-canvas border border-dashed border-line-strong px-5 py-12 text-center space-y-3">
        <p className="text-sm sm:text-base font-medium text-ink">
          Belum ada mata kuliah di {semesterName}
        </p>
        <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto leading-relaxed">
          Tambahkan mata kuliah beserta SKS (1–6) dan nilai indeks untuk mulai menghitung IP
          semester.
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={onAddCourse}
            className="pressable inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-neutral-800"
          >
            <PlusIcon />
            <span>Tambah mata kuliah</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Tampilan Ponsel (< md): Kartu 2 baris agar rapi di 360px tanpa scroll horizontal */}
      <div className="md:hidden space-y-3">
        {courses.map((course, idx) => (
          <div
            key={course.id}
            className="rounded-2xl bg-canvas border border-hairline p-3.5 space-y-3"
          >
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0 space-y-1">
                <label
                  htmlFor={`mobile-name-${course.id}`}
                  className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-subtle"
                >
                  <span>Mata Kuliah {idx + 1}</span>
                  {course.code ? (
                    <span className="rounded bg-white border border-hairline px-1.5 py-0.5 text-ink">
                      {course.code}
                    </span>
                  ) : null}
                </label>
                {course.name.trim() && renamingCourseId !== course.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenGradeModal(course.id)}
                      className="pressable flex-1 min-w-0 h-10 rounded-xl border border-hairline bg-white px-3 text-left text-sm font-medium text-ink hover:border-ink flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{course.name}</span>
                      {course.gradeBreakdown ? (
                        <span className="font-mono text-[11px] text-diaBlue shrink-0 tabular-nums">
                          {(() => {
                            const s = calculateCourseGrade(course.gradeBreakdown).finalScore;
                            return s !== null ? s.toFixed(1) : "Rincian";
                          })()}
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] text-subtle shrink-0">
                          Hitung
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingCourseId(course.id)}
                      aria-label={`Ubah nama ${course.name}`}
                      className="pressable inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-hairline bg-white text-subtle hover:text-ink"
                    >
                      <EditIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <input
                      id={`mobile-name-${course.id}`}
                      data-course-name-id={course.id}
                      type="text"
                      value={course.name}
                      onChange={(e) => onUpdateCourse(course.id, { name: e.target.value })}
                      onBlur={() => setRenamingCourseId(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setRenamingCourseId(null);
                      }}
                      placeholder="Nama mata kuliah..."
                      className="h-10 w-full rounded-xl border border-hairline bg-white px-3 text-sm text-ink placeholder:text-subtle focus:border-ink"
                    />
                    <button
                      type="button"
                      onClick={() => onOpenGradeModal(course.id)}
                      className="pressable shrink-0 h-10 rounded-xl border border-hairline bg-white px-2.5 text-xs font-medium text-ink hover:border-ink"
                    >
                      Nilai
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onRemoveCourse(course.id)}
                aria-label={`Hapus mata kuliah ${course.name || `baris ${idx + 1}`}`}
                className="pressable mt-5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-hairline bg-white text-subtle hover:border-[#b91c1c] hover:text-[#b91c1c]"
              >
                <TrashIcon />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <span
                  id={`mobile-sks-label-${course.id}`}
                  className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
                >
                  SKS
                </span>
                <CustomSelect
                  id={`mobile-sks-${course.id}`}
                  ariaLabelledBy={`mobile-sks-label-${course.id}`}
                  value={String(course.sks)}
                  options={sksSelectOptions}
                  onChange={(val) =>
                    onUpdateCourse(course.id, { sks: Number.parseInt(val, 10) })
                  }
                  size="sm"
                  triggerClassName="h-10 rounded-xl bg-white"
                />
              </div>

              <div className="space-y-1">
                <span
                  id={`mobile-grade-label-${course.id}`}
                  className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
                >
                  Nilai
                </span>
                <CustomSelect
                  id={`mobile-grade-${course.id}`}
                  ariaLabelledBy={`mobile-grade-label-${course.id}`}
                  value={course.grade}
                  options={gradeSelectOptions}
                  onChange={(val) => onUpdateCourse(course.id, { grade: val })}
                  size="sm"
                  align="right"
                  triggerClassName="h-10 rounded-xl bg-white"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tampilan Tablet/Desktop (>= md): Tabel bersih 4 kolom */}
      <div className="hidden md:block rounded-2xl border border-hairline overflow-hidden">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-canvas border-b border-hairline font-mono text-[11px] uppercase tracking-wider text-subtle">
              <th scope="col" className="py-3 pl-4 pr-2 font-medium">
                Nama Mata Kuliah
              </th>
              <th scope="col" className="py-3 px-2 font-medium w-[98px]">
                SKS
              </th>
              <th scope="col" className="py-3 px-2 font-medium w-[116px]">
                Nilai
              </th>
              <th scope="col" className="py-3 pl-1 pr-3 font-medium text-right w-[52px]">
                Hapus
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline bg-white">
            {courses.map((course, idx) => (
              <tr key={course.id} className="hover:bg-canvas/60 transition-colors">
                <td className="py-2.5 pl-4 pr-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {course.code ? (
                      <span className="shrink-0 rounded-md bg-canvas border border-hairline px-2 py-1 font-mono text-[11px] text-muted">
                        {course.code}
                      </span>
                    ) : null}
                    {course.name.trim() && renamingCourseId !== course.id ? (
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenGradeModal(course.id)}
                          title="Klik untuk membuka kalkulator nilai indeks (UAS, UTS, 2x KBF, Tugas)"
                          className="group flex-1 min-w-0 h-9 rounded-lg px-2 text-left text-sm text-ink hover:bg-canvas transition-colors flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-medium group-hover:underline underline-offset-4">
                            {course.name}
                          </span>
                          {course.gradeBreakdown ? (
                            (() => {
                              const calc = calculateCourseGrade(course.gradeBreakdown);
                              return calc.finalScore !== null ? (
                                <span className="shrink-0 rounded-full bg-canvas border border-hairline px-2 py-0.5 font-mono text-[10px] text-diaBlue tabular-nums">
                                  {calc.finalScore.toFixed(1)}
                                </span>
                              ) : (
                                <span className="shrink-0 font-mono text-[10px] text-subtle opacity-0 group-hover:opacity-100 transition-opacity">
                                  Hitung
                                </span>
                              );
                            })()
                          ) : (
                            <span className="shrink-0 font-mono text-[10px] text-subtle opacity-0 group-hover:opacity-100 transition-opacity">
                              Hitung nilai
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingCourseId(course.id)}
                          aria-label={`Ubah nama ${course.name}`}
                          title="Ubah nama mata kuliah"
                          className="pressable inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-subtle hover:bg-canvas hover:text-ink"
                        >
                          <EditIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <label htmlFor={`desktop-name-${course.id}`} className="sr-only">
                          Nama mata kuliah baris {idx + 1}
                        </label>
                        <input
                          id={`desktop-name-${course.id}`}
                          data-course-name-id={course.id}
                          type="text"
                          value={course.name}
                          onChange={(e) => onUpdateCourse(course.id, { name: e.target.value })}
                          onBlur={() => setRenamingCourseId(null)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") setRenamingCourseId(null);
                          }}
                          placeholder="Nama mata kuliah..."
                          className="h-9 w-full min-w-0 rounded-lg border border-hairline bg-white px-2 text-sm text-ink placeholder:text-subtle focus:border-ink transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => onOpenGradeModal(course.id)}
                          title="Buka kalkulator nilai mata kuliah"
                          className="pressable shrink-0 rounded-lg border border-hairline bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink hover:border-ink"
                        >
                          Rincian
                        </button>
                      </div>
                    )}
                  </div>
                </td>
                <td className="py-2.5 px-2">
                  <CustomSelect
                    id={`desktop-sks-${course.id}`}
                    ariaLabel={`SKS untuk ${course.name || `baris ${idx + 1}`}`}
                    value={String(course.sks)}
                    options={sksSelectOptions}
                    onChange={(val) =>
                      onUpdateCourse(course.id, { sks: Number.parseInt(val, 10) })
                    }
                    size="sm"
                    menuMinWidth={112}
                  />
                </td>
                <td className="py-2.5 px-2">
                  <CustomSelect
                    id={`desktop-grade-${course.id}`}
                    ariaLabel={`Nilai untuk ${course.name || `baris ${idx + 1}`}`}
                    value={course.grade}
                    options={gradeSelectOptions}
                    onChange={(val) => onUpdateCourse(course.id, { grade: val })}
                    size="sm"
                    align="right"
                    menuMinWidth={132}
                  />
                </td>
                <td className="py-2.5 pl-1 pr-3 text-right">
                  <button
                    type="button"
                    onClick={() => onRemoveCourse(course.id)}
                    aria-label={`Hapus mata kuliah ${course.name || `baris ${idx + 1}`}`}
                    title="Hapus mata kuliah"
                    className="pressable inline-flex h-9 w-9 items-center justify-center rounded-lg text-subtle hover:bg-canvas hover:text-[#b91c1c] transition-colors"
                  >
                    <TrashIcon />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
