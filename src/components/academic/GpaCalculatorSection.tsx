"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { faculties, getFacultyByCode, type FacultyCode } from "@/data/faculties";
import {
  CALCULATOR_STORAGE_KEY,
  CALCULATOR_STORAGE_VERSION,
  GRADE_OPTIONS,
  GRADE_WEIGHTS,
  SKS_OPTIONS,
  STEIK_TRACKS,
  addCourseToSemester,
  addSemester,
  calculateCumulativeSummary,
  calculateSemesterSummary,
  canRemoveSemester,
  createInitialFacultyState,
  hasAlternativeTracks,
  isSemesterIncludedInIpk,
  parseCalculatorStorage,
  removeCourseFromSemester,
  removeSemester,
  serializeCalculatorStorage,
  setSelectedTrack,
  updateCourseInSemester,
  type CalculatorStoragePayload,
  type FacultyCalculatorState,
  type GradeLetter,
  type SteikTrack,
} from "@/lib/gpaCalculator";
import { ConfirmDialog } from "@/components/academic/ConfirmDialog";
import { CourseGradeModal } from "@/components/academic/CourseGradeModal";
import { GpaCourseTable } from "@/components/academic/GpaCourseTable";
import { GpaSemesterSidebar } from "@/components/academic/GpaSemesterSidebar";
import type { CourseGradeBreakdown } from "@/lib/courseGradeCalculator";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { CheckIcon, PlusIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

type FeedbackTone = "success" | "error" | "neutral";

interface FeedbackMessage {
  tone: FeedbackTone;
  text: string;
}

type PendingConfirmation =
  | { type: "reset" }
  | { type: "delete-semester"; semesterId: string; semesterName: string; courseCount: number; totalSks: number }
  | null;

function formatSavedTime(isoString: string): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return "";
  }
}

export function GpaCalculatorSection() {
  const [activeFaculty, setActiveFaculty] = useState<FacultyCode>("STEI-K");
  const [byFaculty, setByFaculty] = useState<
    Partial<Record<FacultyCode, FacultyCalculatorState>>
  >(() => ({
    "STEI-K": createInitialFacultyState("STEI-K"),
  }));
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string>("");
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation>(null);
  const [gradeModalCourseId, setGradeModalCourseId] = useState<string | null>(null);
  const lastAddedCourseIdRef = useRef<string | null>(null);

  // Muat data tersimpan dari localStorage secara aman saat komponen aktif di browser
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CALCULATOR_STORAGE_KEY);
      if (raw === null) return;

      const parsed = parseCalculatorStorage(raw);
      if (parsed) {
        setActiveFaculty(parsed.activeFaculty);
        setByFaculty((prev) => ({
          ...prev,
          ...parsed.byFaculty,
        }));
        setLastSavedAt(parsed.savedAt);
        setHasUnsavedChanges(false);
      } else {
        setFeedback({
          tone: "neutral",
          text: "Data kalkulator tersimpan tidak valid, sehingga dikembalikan ke bawaan.",
        });
      }
    } catch {
      // Abaikan jika localStorage diblokir browser
    }
  }, []);

  const currentState: FacultyCalculatorState = useMemo(() => {
    return byFaculty[activeFaculty] ?? createInitialFacultyState(activeFaculty);
  }, [byFaculty, activeFaculty]);

  const activeSemester = useMemo(() => {
    return (
      currentState.semesters.find((s) => s.id === currentState.activeSemesterId) ??
      currentState.semesters[0]
    );
  }, [currentState]);

  const semesterSummaries = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateSemesterSummary>>();
    for (const sem of currentState.semesters) {
      map.set(sem.id, calculateSemesterSummary(sem.courses));
    }
    return map;
  }, [currentState.semesters]);

  const activeSemesterSummary = useMemo(() => {
    return (
      semesterSummaries.get(activeSemester.id) ??
      calculateSemesterSummary(activeSemester.courses)
    );
  }, [semesterSummaries, activeSemester]);

  const cumulativeSummary = useMemo(() => {
    return calculateCumulativeSummary(
      currentState.semesters,
      currentState.selectedTrack
    );
  }, [currentState.semesters, currentState.selectedTrack]);

  const showTrackSelector = useMemo(
    () => hasAlternativeTracks(currentState.semesters),
    [currentState.semesters]
  );

  const activeFacultyInfo = useMemo(
    () => getFacultyByCode(activeFaculty),
    [activeFaculty]
  );

  const facultySelectOptions = useMemo<CustomSelectOption<FacultyCode>[]>(
    () =>
      faculties.map((fac) => ({
        value: fac.code,
        badge: fac.code,
        label: fac.fullName,
        meta: fac.hasCourseMaterials ? "Preset" : undefined,
      })),
    []
  );

  const sksSelectOptions = useMemo<CustomSelectOption<string>[]>(
    () =>
      SKS_OPTIONS.map((sks) => ({
        value: String(sks),
        label: `${sks} SKS`,
      })),
    []
  );

  const gradeSelectOptions = useMemo<CustomSelectOption<GradeLetter>[]>(
    () =>
      GRADE_OPTIONS.map((grade) => ({
        value: grade,
        label: grade,
        triggerLabel: `${grade} (${GRADE_WEIGHTS[grade].toFixed(1)})`,
        meta: GRADE_WEIGHTS[grade].toFixed(1),
      })),
    []
  );

  const activeSemesterIncluded = isSemesterIncludedInIpk(
    activeSemester,
    currentState.selectedTrack
  );

  // Fokus otomatis ke input nama mata kuliah yang baru ditambahkan (sesuai viewport aktif)
  useEffect(() => {
    if (!lastAddedCourseIdRef.current) return;
    const targetId = lastAddedCourseIdRef.current;
    lastAddedCourseIdRef.current = null;
    const inputs = document.querySelectorAll<HTMLInputElement>(
      `input[data-course-name-id="${targetId}"]`
    );
    const visibleInput = Array.from(inputs).find((el) => el.offsetParent !== null);
    visibleInput?.focus();
  }, [activeSemester.courses]);

  const updateCurrentFacultyState = useCallback(
    (updater: (prev: FacultyCalculatorState) => FacultyCalculatorState) => {
      setByFaculty((prev) => {
        const base = prev[activeFaculty] ?? createInitialFacultyState(activeFaculty);
        const next = updater(base);
        return {
          ...prev,
          [activeFaculty]: next,
        };
      });
      setHasUnsavedChanges(true);
      setFeedback(null);
    },
    [activeFaculty]
  );

  function handleFacultyChange(nextFaculty: FacultyCode) {
    setActiveFaculty(nextFaculty);
    setByFaculty((prev) => {
      if (prev[nextFaculty]) return prev;
      return {
        ...prev,
        [nextFaculty]: createInitialFacultyState(nextFaculty),
      };
    });
    setHasUnsavedChanges(true);
    setFeedback(null);
  }

  function handleTrackChange(track: SteikTrack) {
    updateCurrentFacultyState((prev) => setSelectedTrack(prev, track));
  }

  function handleSelectSemester(semesterId: string) {
    setByFaculty((prev) => {
      const base = prev[activeFaculty] ?? createInitialFacultyState(activeFaculty);
      return {
        ...prev,
        [activeFaculty]: {
          ...base,
          activeSemesterId: semesterId,
        },
      };
    });
  }

  function handleAddCourse() {
    const newCourseId = `course-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    lastAddedCourseIdRef.current = newCourseId;
    updateCurrentFacultyState((prev) =>
      addCourseToSemester(prev, activeSemester.id, {
        id: newCourseId,
        name: "",
        sks: 2,
        grade: "A",
      })
    );
  }

  function handleUpdateCourse(
    courseId: string,
    patch: {
      name?: string;
      sks?: number;
      grade?: GradeLetter;
      gradeBreakdown?: CourseGradeBreakdown;
    }
  ) {
    updateCurrentFacultyState((prev) =>
      updateCourseInSemester(prev, activeSemester.id, courseId, patch)
    );
  }

  function handleSaveCourseBreakdown(
    courseId: string,
    breakdown: CourseGradeBreakdown,
    appliedGrade?: GradeLetter,
  ) {
    updateCurrentFacultyState((prev) =>
      updateCourseInSemester(prev, activeSemester.id, courseId, {
        gradeBreakdown: breakdown,
        ...(appliedGrade ? { grade: appliedGrade } : {}),
      }),
    );
    setGradeModalCourseId(null);
  }

  function handleRemoveCourse(courseId: string) {
    updateCurrentFacultyState((prev) =>
      removeCourseFromSemester(prev, activeSemester.id, courseId)
    );
  }

  function handleAddSemester() {
    updateCurrentFacultyState((prev) => addSemester(prev));
  }

  function handleRequestDeleteSemester(semesterId: string) {
    const target = currentState.semesters.find((s) => s.id === semesterId);
    if (!target || !canRemoveSemester(currentState, semesterId)) return;
    const summary = semesterSummaries.get(semesterId) ?? calculateSemesterSummary(target.courses);
    setPendingConfirm({
      type: "delete-semester",
      semesterId: target.id,
      semesterName: target.name,
      courseCount: target.courses.length,
      totalSks: summary.totalSks,
    });
  }

  function handleSave() {
    const nowIso = new Date().toISOString();
    const nextByFaculty: Partial<Record<FacultyCode, FacultyCalculatorState>> = {
      ...byFaculty,
      [activeFaculty]: currentState,
    };

    const payload: CalculatorStoragePayload = {
      version: CALCULATOR_STORAGE_VERSION,
      activeFaculty,
      byFaculty: nextByFaculty,
      savedAt: nowIso,
    };

    try {
      window.localStorage.setItem(
        CALCULATOR_STORAGE_KEY,
        serializeCalculatorStorage(payload)
      );
      setByFaculty(nextByFaculty);
      setLastSavedAt(nowIso);
      setHasUnsavedChanges(false);
      const timeLabel = formatSavedTime(nowIso);
      setFeedback({
        tone: "success",
        text: timeLabel
          ? `Data kalkulator berhasil disimpan di peramban (${timeLabel}).`
          : "Data kalkulator berhasil disimpan di peramban.",
      });
    } catch {
      setFeedback({
        tone: "error",
        text: "Gagal menyimpan data ke peramban. Pastikan localStorage tidak diblokir.",
      });
    }
  }

  function handleConfirmDialogAction() {
    if (!pendingConfirm) return;

    if (pendingConfirm.type === "delete-semester") {
      const targetName = pendingConfirm.semesterName;
      const targetId = pendingConfirm.semesterId;
      updateCurrentFacultyState((prev) => removeSemester(prev, targetId));
      setFeedback({
        tone: "neutral",
        text: `${targetName} dihapus. Klik "Simpan" untuk memperbarui data tersimpan.`,
      });
      setPendingConfirm(null);
      return;
    }

    if (pendingConfirm.type === "reset") {
      const freshState = createInitialFacultyState(activeFaculty);
      const nextByFaculty: Partial<Record<FacultyCode, FacultyCalculatorState>> = {
        ...byFaculty,
        [activeFaculty]: freshState,
      };
      setByFaculty(nextByFaculty);
      setHasUnsavedChanges(false);

      // Sinkronkan kondisi reset ke localStorage agar tetap bersih saat halaman dimuat ulang
      try {
        const nowIso = new Date().toISOString();
        const payload: CalculatorStoragePayload = {
          version: CALCULATOR_STORAGE_VERSION,
          activeFaculty,
          byFaculty: nextByFaculty,
          savedAt: nowIso,
        };
        window.localStorage.setItem(
          CALCULATOR_STORAGE_KEY,
          serializeCalculatorStorage(payload)
        );
        setLastSavedAt(nowIso);
      } catch {
        // Abaikan bila localStorage tidak bisa diakses
      }

      setFeedback({
        tone: "neutral",
        text: `Data kalkulator ${activeFaculty} telah dikembalikan ke bawaan.`,
      });
      setPendingConfirm(null);
    }
  }

  return (
    <section
      id="kalkulator"
      className="scroll-mt-24 border-t border-hairline py-20 sm:py-28"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
        {/* Header Seksi */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-subtle block mb-3">
              03 / Kalkulator IPK
            </span>
            <h2 className="section-display text-ink">
              Simulasi IP semester dan IPK kumulatif.
            </h2>
          </div>
          <p className="text-[16px] sm:text-[17px] leading-[1.6] text-muted max-w-md">
            Hasil berubah langsung saat nilai atau SKS diubah. Tanpa login—simpan langsung di
            perambanmu kapan saja.
          </p>
        </div>

        {/* Kartu Utama Kalkulator */}
        <div className="bg-white border border-hairline rounded-[28px] p-5 sm:p-8 lg:p-10 space-y-8">
          {/* Baris Atas: Pilih Fakultas + Jalur Alternatif STEI-K */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
            <div className={cn("space-y-2 min-w-0", showTrackSelector ? "lg:col-span-6" : "lg:col-span-8")}>
              <span
                id="calculator-faculty-label"
                className="block font-mono text-[11px] uppercase tracking-wider text-subtle"
              >
                Fakultas / Sekolah
              </span>
              <CustomSelect
                id="calculator-faculty-select"
                ariaLabelledBy="calculator-faculty-label"
                value={activeFaculty}
                options={facultySelectOptions}
                onChange={handleFacultyChange}
                size="md"
              />
              <p className="text-xs text-muted">
                {activeFaculty === "STEI-K"
                  ? "Terisi otomatis dengan kurikulum TPB, Semester 2 IF, dan Semester 2 STI (nilai awal A)."
                  : `${activeFacultyInfo.code} dimulai dari satu semester kosong yang dapat kamu isi sendiri.`}
              </p>
            </div>

            {showTrackSelector ? (
              <div className="lg:col-span-6 space-y-2">
                <span
                  id="track-selector-label"
                  className="block font-mono text-[11px] uppercase tracking-wider text-subtle"
                >
                  Jalur Alternatif Semester 2 (Masuk IPK)
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="track-selector-label"
                  className="grid grid-cols-2 gap-1.5 rounded-xl bg-canvas border border-hairline p-1"
                >
                  {STEIK_TRACKS.map((track) => {
                    const isSelected = currentState.selectedTrack === track;
                    return (
                      <button
                        key={track}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleTrackChange(track)}
                        className={cn(
                          "pressable h-9 rounded-lg px-3 text-xs sm:text-sm font-medium transition-colors",
                          isSelected
                            ? "bg-diaBlue text-white"
                            : "text-muted hover:text-ink"
                        )}
                      >
                        {track === "IF" ? "Jalur IF" : "Jalur STI"}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted">
                  IPK menghitung TPB, Semester 2 {currentState.selectedTrack}, dan seluruh semester
                  tambahan.
                </p>
              </div>
            ) : (
              <div className="lg:col-span-4 flex lg:justify-end">
                <span className="inline-flex items-center rounded-full bg-canvas border border-hairline px-3.5 py-1.5 font-mono text-[11px] text-subtle">
                  SEMUA SEMESTER DIHITUNG KE IPK
                </span>
              </div>
            )}
          </div>

          {/* Kartu Ringkasan IPK Keseluruhan & IP Semester Aktif */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* IPK Keseluruhan */}
            <div className="rounded-2xl bg-ink text-white p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-white/70">
                  IPK Keseluruhan
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] text-white">
                  {showTrackSelector
                    ? `TPB + ${currentState.selectedTrack}`
                    : `${cumulativeSummary.includedSemesterIds.length} semester`}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <p
                  data-testid="ipk-value"
                  className="text-4xl sm:text-5xl font-light tracking-[-0.04em] tabular-nums"
                >
                  {cumulativeSummary.formattedIpk}
                </p>
                <div className="text-right font-mono text-xs text-white/75 tabular-nums">
                  <p>{cumulativeSummary.totalSks} SKS dihitung</p>
                  <p>{cumulativeSummary.includedSemesterIds.length} semester</p>
                </div>
              </div>
            </div>

            {/* IP Semester Aktif */}
            <div className="rounded-2xl bg-canvas border border-hairline p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                  IP Semester Aktif
                </span>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 font-mono text-[11px]",
                    activeSemesterIncluded
                      ? "bg-diaBlue text-white"
                      : "bg-white border border-hairline text-muted"
                  )}
                >
                  {activeSemesterIncluded ? "Masuk IPK" : "Tidak masuk IPK"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <p
                  data-testid="active-ip-value"
                  className="text-4xl sm:text-5xl font-light tracking-[-0.04em] tabular-nums text-ink"
                >
                  {activeSemesterSummary.formattedIp}
                </p>
                <div className="text-right font-mono text-xs text-muted tabular-nums min-w-0">
                  <p className="truncate text-ink font-medium">{activeSemester.name}</p>
                  <p>
                    {activeSemesterSummary.totalSks} SKS &bull; {activeSemester.courses.length}{" "}
                    matkul
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Area Kerja 2 Kolom: Daftar Semester (Kiri) + Tabel Mata Kuliah (Kanan) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pt-2 border-t border-hairline">
            <GpaSemesterSidebar
              state={currentState}
              activeSemesterId={activeSemester.id}
              semesterSummaries={semesterSummaries}
              onSelectSemester={handleSelectSemester}
              onAddSemester={handleAddSemester}
              onRequestDeleteSemester={handleRequestDeleteSemester}
            />

            {/* Tabel Mata Kuliah Semester Aktif */}
            <div className="lg:col-span-8 space-y-5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div>
                  <h3 className="text-lg sm:text-xl font-medium tracking-[-0.02em] text-ink">
                    {activeSemester.name}
                  </h3>
                  <p className="text-xs font-mono text-subtle tabular-nums mt-0.5">
                    {activeSemester.courses.length} MATA KULIAH &bull;{" "}
                    {activeSemesterSummary.totalSks} SKS &bull; IP {activeSemesterSummary.formattedIp}
                  </p>
                  <p className="text-[11px] text-muted mt-1">
                    Klik nama mata kuliah untuk menghitung nilai indeks (UAS, UTS, 2x KBF, Tugas).
                  </p>
                </div>

                {!activeSemesterIncluded && activeSemester.track ? (
                  <button
                    type="button"
                    onClick={() => handleTrackChange(activeSemester.track!)}
                    className="pressable rounded-full bg-canvas border border-hairline px-3.5 py-1.5 text-xs font-medium text-diaBlue hover:border-diaBlue"
                  >
                    Pakai jalur {activeSemester.track} untuk IPK
                  </button>
                ) : null}
              </div>

              <GpaCourseTable
                semesterName={activeSemester.name}
                courses={activeSemester.courses}
                sksSelectOptions={sksSelectOptions}
                gradeSelectOptions={gradeSelectOptions}
                onAddCourse={handleAddCourse}
                onUpdateCourse={handleUpdateCourse}
                onOpenGradeModal={(courseId) => setGradeModalCourseId(courseId)}
                onRemoveCourse={handleRemoveCourse}
              />

              {/* Tombol Aksi: Tambah Mata Kuliah, Simpan, Reset */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleAddCourse}
                  className="pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-canvas border border-hairline px-5 text-sm font-medium text-ink hover:border-ink"
                >
                  <PlusIcon />
                  <span>Tambah mata kuliah</span>
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingConfirm({ type: "reset" })}
                    className="pressable inline-flex h-10 flex-1 sm:flex-none items-center justify-center rounded-full bg-white border border-hairline px-5 text-sm font-medium text-ink hover:border-ink"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="pressable inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-neutral-800"
                  >
                    <CheckIcon />
                    <span>Simpan</span>
                  </button>
                </div>
              </div>

              {/* Umpan Balik Simpan / Status */}
              <div
                role="status"
                aria-live="polite"
                className="min-h-[24px] flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                {feedback ? (
                  <p
                    className={cn(
                      "rounded-full px-3 py-1 font-medium",
                      feedback.tone === "success" &&
                        "bg-[#f0fdf4] border border-[#bbf7d0] text-[#166534]",
                      feedback.tone === "error" &&
                        "bg-[#fef2f2] border border-[#fecaca] text-[#991b1b]",
                      feedback.tone === "neutral" &&
                        "bg-canvas border border-hairline text-muted"
                    )}
                  >
                    {feedback.text}
                  </p>
                ) : hasUnsavedChanges ? (
                  <span className="font-mono text-[11px] text-subtle">
                    Ada perubahan belum disimpan di peramban
                  </span>
                ) : lastSavedAt ? (
                  <span className="font-mono text-[11px] text-subtle">
                    Terakhir disimpan pukul {formatSavedTime(lastSavedAt)}
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-subtle">
                    Klik &ldquo;Simpan&rdquo; untuk menyimpan simulasi di peramban ini
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Legenda Bobot Nilai */}
          <div className="pt-5 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-[11px] text-subtle tabular-nums">
            <span>
              BOBOT: A=4.0 &middot; AB=3.5 &middot; B=3.0 &middot; BC=2.5 &middot; C=2.0 &middot;
              D=1.0 &middot; E=0.0
            </span>
            <span>SKS: BILANGAN BULAT 1–6</span>
          </div>
        </div>
      </div>

      <CourseGradeModal
        open={gradeModalCourseId !== null}
        course={
          gradeModalCourseId
            ? activeSemester.courses.find((c) => c.id === gradeModalCourseId) ?? null
            : null
        }
        onClose={() => setGradeModalCourseId(null)}
        onSaveBreakdown={handleSaveCourseBreakdown}
      />

      {/* Dialog Konfirmasi Reset / Hapus Semester */}
      <ConfirmDialog
        open={pendingConfirm !== null}
        title={
          pendingConfirm?.type === "reset"
            ? `Reset kalkulator ${activeFaculty}?`
            : pendingConfirm?.type === "delete-semester"
              ? `Hapus ${pendingConfirm.semesterName}?`
              : ""
        }
        description={
          pendingConfirm?.type === "reset"
            ? activeFaculty === "STEI-K"
              ? "Seluruh perubahan nilai, mata kuliah, dan semester tambahan pada STEI-K akan dikembalikan ke data awal (TPB, Semester 2 IF, dan Semester 2 STI bernilai A)."
              : `Seluruh mata kuliah dan semester pada ${activeFaculty} akan dihapus dan dikembalikan ke satu semester kosong.`
            : pendingConfirm?.type === "delete-semester"
              ? `${pendingConfirm.semesterName} berisi ${pendingConfirm.courseCount} mata kuliah (${pendingConfirm.totalSks} SKS) dan akan dihapus dari perhitungan IPK.`
              : ""
        }
        confirmLabel={
          pendingConfirm?.type === "reset" ? "Ya, reset data" : "Ya, hapus semester"
        }
        tone="danger"
        onConfirm={handleConfirmDialogAction}
        onCancel={() => setPendingConfirm(null)}
      />
    </section>
  );
}
