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
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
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
        highlightDot: fac.hasCourseMaterials,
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
    patch: { name?: string; sks?: number; grade?: GradeLetter }
  ) {
    updateCurrentFacultyState((prev) =>
      updateCourseInSemester(prev, activeSemester.id, courseId, patch)
    );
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
            {/* Daftar Semester beserta IP */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-subtle whitespace-nowrap">
                  Daftar Semester ({currentState.semesters.length})
                </h3>
                <button
                  type="button"
                  onClick={handleAddSemester}
                  className="pressable shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-canvas border border-hairline px-3 py-1.5 text-xs font-medium text-ink hover:border-ink"
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                    <path
                      d="M8 3.25V12.75M3.25 8H12.75"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>Tambah semester</span>
                </button>
              </div>

              <div
                className="space-y-2"
                role="tablist"
                aria-label="Daftar semester kalkulator"
              >
                {currentState.semesters.map((sem) => {
                  const isActive = sem.id === activeSemester.id;
                  const summary =
                    semesterSummaries.get(sem.id) ?? calculateSemesterSummary(sem.courses);
                  const included = isSemesterIncludedInIpk(sem, currentState.selectedTrack);
                  const removable = canRemoveSemester(currentState, sem.id);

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
                        onClick={() => handleSelectSemester(sem.id)}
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
                          onClick={() => handleRequestDeleteSemester(sem.id)}
                          aria-label={`Hapus ${sem.name}`}
                          title={`Hapus ${sem.name}`}
                          className={cn(
                            "pressable shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
                            isActive
                              ? "text-white/75 hover:bg-white/15 hover:text-white"
                              : "text-subtle hover:bg-white hover:text-[#b91c1c]"
                          )}
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="h-4 w-4"
                          >
                            <path
                              d="M4.5 6H15.5M8 6V4.5C8 4.22 8.22 4 8.5 4H11.5C11.78 4 12 4.22 12 4.5V6M6 6L6.7 15.1C6.74 15.61 7.16 16 7.67 16H12.33C12.84 16 13.26 15.61 13.3 15.1L14 6"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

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

              {activeSemester.courses.length === 0 ? (
                <div className="rounded-2xl bg-canvas border border-dashed border-line-strong px-5 py-12 text-center space-y-3">
                  <p className="text-sm sm:text-base font-medium text-ink">
                    Belum ada mata kuliah di {activeSemester.name}
                  </p>
                  <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto leading-relaxed">
                    Tambahkan mata kuliah beserta SKS (1–6) dan nilai indeks untuk mulai menghitung IP
                    semester.
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleAddCourse}
                      className="pressable inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-neutral-800"
                    >
                      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                        <path
                          d="M8 3.25V12.75M3.25 8H12.75"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>Tambah mata kuliah</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Tampilan Ponsel (< md): Kartu 2 baris agar rapi di 360px tanpa scroll horizontal */}
                  <div className="md:hidden space-y-3">
                    {activeSemester.courses.map((course, idx) => (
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
                              onChange={(e) =>
                                handleUpdateCourse(course.id, { name: e.target.value })
                              }
                              placeholder="Nama mata kuliah..."
                              className="h-10 w-full rounded-xl border border-hairline bg-white px-3 text-sm text-ink placeholder:text-subtle focus:border-ink"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveCourse(course.id)}
                            aria-label={`Hapus mata kuliah ${course.name || `baris ${idx + 1}`}`}
                            className="pressable mt-5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-hairline bg-white text-subtle hover:border-[#b91c1c] hover:text-[#b91c1c]"
                          >
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 20 20"
                              fill="none"
                              className="h-4 w-4"
                            >
                              <path
                                d="M4.5 6H15.5M8 6V4.5C8 4.22 8.22 4 8.5 4H11.5C11.78 4 12 4.22 12 4.5V6M6 6L6.7 15.1C6.74 15.61 7.16 16 7.67 16H12.33C12.84 16 13.26 15.61 13.3 15.1L14 6"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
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
                                handleUpdateCourse(course.id, {
                                  sks: Number.parseInt(val, 10),
                                })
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
                              onChange={(val) =>
                                handleUpdateCourse(course.id, {
                                  grade: val,
                                })
                              }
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
                        {activeSemester.courses.map((course, idx) => (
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
                                  onChange={(e) =>
                                    handleUpdateCourse(course.id, { name: e.target.value })
                                  }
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
                                  handleUpdateCourse(course.id, {
                                    sks: Number.parseInt(val, 10),
                                  })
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
                                onChange={(val) =>
                                  handleUpdateCourse(course.id, {
                                    grade: val,
                                  })
                                }
                                size="sm"
                                align="right"
                                menuMinWidth={132}
                              />
                            </td>
                            <td className="py-2.5 pl-1 pr-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveCourse(course.id)}
                                aria-label={`Hapus mata kuliah ${course.name || `baris ${idx + 1}`}`}
                                title="Hapus mata kuliah"
                                className="pressable inline-flex h-9 w-9 items-center justify-center rounded-lg text-subtle hover:bg-canvas hover:text-[#b91c1c] transition-colors"
                              >
                                <svg
                                  aria-hidden="true"
                                  viewBox="0 0 20 20"
                                  fill="none"
                                  className="h-4 w-4"
                                >
                                  <path
                                    d="M4.5 6H15.5M8 6V4.5C8 4.22 8.22 4 8.5 4H11.5C11.78 4 12 4.22 12 4.5V6M6 6L6.7 15.1C6.74 15.61 7.16 16 7.67 16H12.33C12.84 16 13.26 15.61 13.3 15.1L14 6"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* Tombol Aksi: Tambah Mata Kuliah, Simpan, Reset */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleAddCourse}
                  className="pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-canvas border border-hairline px-5 text-sm font-medium text-ink hover:border-ink"
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                    <path
                      d="M8 3.25V12.75M3.25 8H12.75"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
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
                    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                      <path
                        d="M3.25 8.5L6.5 11.75L12.75 4.75"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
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
