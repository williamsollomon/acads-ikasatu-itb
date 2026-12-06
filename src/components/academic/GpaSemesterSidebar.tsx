"use client";

import {
  calculateSemesterSummary,
  canRemoveSemester,
  isSemesterIncludedInIpk,
  type FacultyCalculatorState,
  type SemesterCalculationResult,
} from "@/lib/gpaCalculator";
import { PlusIcon, TrashIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

export interface GpaSemesterSidebarProps {
  state: FacultyCalculatorState;
  activeSemesterId: string;
  semesterSummaries: ReadonlyMap<string, SemesterCalculationResult>;
  onSelectSemester: (semesterId: string) => void;
  onAddSemester: () => void;
  onRequestDeleteSemester: (semesterId: string) => void;
}

export function GpaSemesterSidebar({
  state,
  activeSemesterId,
  semesterSummaries,
  onSelectSemester,
  onAddSemester,
  onRequestDeleteSemester,
}: GpaSemesterSidebarProps) {
  return (
    <div className="lg:col-span-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <h3 className="font-mono text-[11px] uppercase tracking-wider text-subtle whitespace-nowrap">
          Daftar Semester ({state.semesters.length})
        </h3>
        <button
          type="button"
          onClick={onAddSemester}
          className="pressable shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-canvas border border-hairline px-3 py-1.5 text-xs font-medium text-ink hover:border-ink"
        >
          <PlusIcon />
          <span>Tambah semester</span>
        </button>
      </div>

      <div className="space-y-2" role="tablist" aria-label="Daftar semester kalkulator">
        {state.semesters.map((sem) => {
          const isActive = sem.id === activeSemesterId;
          const summary =
            semesterSummaries.get(sem.id) ?? calculateSemesterSummary(sem.courses);
          const included = isSemesterIncludedInIpk(sem, state.selectedTrack);
          const removable = canRemoveSemester(state, sem.id);

          return (
            <div
              key={sem.id}
              className={cn(
                "flex items-center gap-2 rounded-2xl border p-1.5 transition-colors",
                isActive
                  ? "bg-ink border-ink text-white"
                  : "bg-canvas border-hairline text-ink hover:border-neutral-300"
              )}
            >
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectSemester(sem.id)}
                className="pressable flex-1 min-w-0 flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{sem.name}</p>
                  <p
                    className={cn(
                      "font-mono text-[11px] tabular-nums mt-0.5",
                      isActive ? "text-white/75" : "text-subtle"
                    )}
                  >
                    {summary.totalSks} SKS
                    {sem.track
                      ? included
                        ? " · Jalur aktif"
                        : " · Tidak masuk IPK"
                      : ""}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 font-mono text-xs font-medium tabular-nums",
                    isActive
                      ? "bg-white/15 text-white"
                      : included
                        ? "bg-white border border-hairline text-ink"
                        : "bg-white/70 border border-hairline text-subtle"
                  )}
                >
                  {summary.formattedIp}
                </span>
              </button>

              {removable ? (
                <button
                  type="button"
                  onClick={() => onRequestDeleteSemester(sem.id)}
                  aria-label={`Hapus ${sem.name}`}
                  title={`Hapus ${sem.name}`}
                  className={cn(
                    "pressable shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
                    isActive
                      ? "text-white/75 hover:bg-white/15 hover:text-white"
                      : "text-subtle hover:bg-white hover:text-[#b91c1c]"
                  )}
                >
                  <TrashIcon />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
