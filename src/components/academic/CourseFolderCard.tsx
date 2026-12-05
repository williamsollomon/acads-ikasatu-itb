"use client";

import type { CourseItem } from "@/data/courses";
import { cn } from "@/lib/utils";

export interface CourseFolderCardProps {
  course: CourseItem;
  index: number;
  onSelect: (course: CourseItem, triggerElement: HTMLButtonElement) => void;
}

export function CourseFolderCard({ course, index, onSelect }: CourseFolderCardProps) {
  // Fase dan durasi sedikit berbeda per folder agar gerak mengambang terasa organik
  const durationSec = 4.2 + (index % 4) * 0.45;
  const delaySec = -((index * 0.65) % 4.0);
  const hasFolder = course.hasDriveFolder;

  return (
    <div
      className="folder-float"
      style={{
        animationDuration: `${durationSec}s`,
        animationDelay: `${delaySec}s`,
      }}
    >
      <button
        type="button"
        onClick={(e) => onSelect(course, e.currentTarget)}
        className="group pressable w-full flex flex-col items-center text-center rounded-3xl p-3 sm:p-4 hover:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-diaBlue transition-transform duration-200"
        aria-label={`${course.code} ${course.name}, ${course.sks} SKS${
          hasFolder ? "" : ", tanpa folder Google Drive"
        }`}
      >
        {/* Ikon Folder 3 Lapis: Badan Belakang + Kartu Kode & SKS di Mulut + Saku Depan */}
        <div
          className={cn(
            "relative w-[132px] h-[112px] sm:w-[144px] sm:h-[120px] mb-3.5 transition-shadow duration-200",
            "drop-shadow-[0_10px_18px_rgba(0,0,0,0.08)] group-hover:drop-shadow-[0_18px_28px_rgba(3,88,247,0.18)]"
          )}
        >
          {/* Tab Atas Belakang Folder */}
          <div
            aria-hidden="true"
            className={cn(
              "absolute top-2 left-0 w-[58px] h-[22px] rounded-t-xl",
              hasFolder ? "bg-[#0358f7]" : "bg-[#d4d4d8]"
            )}
          />

          {/* Badan Belakang Folder */}
          <div
            aria-hidden="true"
            className={cn(
              "absolute top-5 inset-x-0 bottom-0 rounded-2xl rounded-tl-none",
              hasFolder ? "bg-[#0358f7]" : "bg-[#d4d4d8]"
            )}
          />

          {/* Kartu Kecil Menyembul di Mulut Folder (Berisi Kode & SKS) */}
          <div
            className={cn(
              "absolute left-2.5 right-2.5 top-2.5 h-[66px] rounded-xl bg-white border border-black/10 px-3 py-2 shadow-sm",
              "flex flex-col justify-start items-start text-left",
              "transition-transform duration-300 ease-out group-hover:-translate-y-2.5"
            )}
          >
            <div className="w-full flex items-center justify-between gap-1">
              <span className="font-mono text-[11px] font-medium tracking-tight text-ink">
                {course.code}
              </span>
              <span
                className={cn(
                  "font-mono text-[10px] font-medium tabular-nums rounded-full px-1.5 py-0.5",
                  hasFolder ? "bg-canvas text-diaBlue" : "bg-canvas text-subtle"
                )}
              >
                {course.sks} SKS
              </span>
            </div>
            <div className="mt-2 space-y-1 w-full" aria-hidden="true">
              <div className="h-1 w-4/5 rounded-full bg-hairline" />
              <div className="h-1 w-1/2 rounded-full bg-hairline" />
            </div>
          </div>

          {/* Saku Depan Folder (Solid tanpa gradient) */}
          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-x-0 bottom-0 h-[62px] sm:h-[66px] rounded-2xl border-t transition-transform duration-300 origin-bottom group-hover:scale-y-[0.97]",
              hasFolder
                ? "bg-[#2670ff] border-white/25"
                : "bg-[#e5e5ea] border-white/60"
            )}
          >
            {/* Lekukan tipis penanda saku map */}
            <div
              className={cn(
                "mx-auto mt-2.5 h-1 w-9 rounded-full",
                hasFolder ? "bg-white/30" : "bg-black/10"
              )}
            />
          </div>
        </div>

        {/* Nama Mata Kuliah & Status */}
        <div className="space-y-1 max-w-[160px]">
          <p className="text-sm font-medium leading-snug text-ink line-clamp-2 group-hover:text-diaBlue transition-colors">
            {course.name}
          </p>
          <p className="font-mono text-[11px] text-subtle tabular-nums">
            {course.code} &middot; {course.sks} SKS
            {!hasFolder ? " • Tanpa folder" : ""}
          </p>
        </div>
      </button>
    </div>
  );
}
