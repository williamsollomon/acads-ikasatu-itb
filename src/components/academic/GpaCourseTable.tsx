"use client";

import type { CalculatorCourse, GradeLetter } from "@/lib/gpaCalculator";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { PlusIcon, TrashIcon } from "@/components/ui/Icons";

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
  onRemoveCourse: (courseId: string) => void;
}

export function GpaCourseTable({
  semesterName,
  courses,
  sksSelectOptions,
  gradeSelectOptions,
  onAddCourse,
  onUpdateCourse,
  onRemoveCourse,
}: GpaCourseTableProps) {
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
                <input
                  id={`mobile-name-${course.id}`}
                  data-course-name-id={course.id}
                  type="text"
                  value={course.name}
                  onChange={(e) => onUpdateCourse(course.id, { name: e.target.value })}
                  placeholder="Nama mata kuliah..."
                  className="h-10 w-full rounded-xl border border-hairline bg-white px-3 text-sm text-ink placeholder:text-subtle focus:border-ink"
                />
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
                    <label htmlFor={`desktop-name-${course.id}`} className="sr-only">
                      Nama mata kuliah baris {idx + 1}
                    </label>
                    <input
                      id={`desktop-name-${course.id}`}
                      data-course-name-id={course.id}
                      type="text"
                      value={course.name}
                      onChange={(e) => onUpdateCourse(course.id, { name: e.target.value })}
                      placeholder="Nama mata kuliah..."
                      className="h-9 w-full min-w-0 rounded-lg border border-transparent bg-transparent px-2 text-sm text-ink placeholder:text-subtle hover:border-hairline focus:border-ink focus:bg-white transition-colors"
                    />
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
