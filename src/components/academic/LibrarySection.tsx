"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CourseItem } from "@/data/courses";
import { faculties, type FacultyCode } from "@/data/faculties";
import { canManageFacultyAccess } from "@/lib/auth";
import {
  loadDemoCustomCourses,
  mergeFacultyCatalog,
  saveDemoCustomCourses,
  type CustomCourseRecord,
} from "@/lib/contentStore";
import { useAuth } from "@/components/auth/AuthProvider";
import { ContactUsButton } from "@/components/layout/ContactModal";
import { CourseFolderCard } from "@/components/academic/CourseFolderCard";
import { CourseDetailModal } from "@/components/academic/CourseDetailModal";
import { CourseEditorModal } from "@/components/academic/CourseEditorModal";
import { CloseIcon, PlusIcon, SearchIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

export interface LibrarySectionProps {
  selectedFaculty: FacultyCode;
  onSelectFaculty: (code: FacultyCode) => void;
}

export function LibrarySection({
  selectedFaculty,
  onSelectFaculty,
}: LibrarySectionProps) {
  const { configured, user } = useAuth();
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeCourse, setActiveCourse] = useState<CourseItem | null>(null);
  const [modalOrigin, setModalOrigin] = useState<{ x: number; y: number }>({
    x: 50,
    y: 50,
  });
  const [customCourses, setCustomCourses] = useState<CustomCourseRecord[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCourseInit, setEditingCourseInit] = useState<{
    id?: string;
    semesterLabel: string;
    code: string;
    name: string;
    sks: number;
    description: string;
    driveUrl: string | null;
  } | null>(null);

  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const loadCustomCourses = useCallback(async () => {
    if (!configured) {
      setCustomCourses(loadDemoCustomCourses());
      return;
    }
    try {
      const res = await fetch("/api/academic/courses", { cache: "no-store" });
      const data = (await res.json()) as {
        configured?: boolean;
        courses?: CustomCourseRecord[];
      };
      if (res.ok && data.configured && Array.isArray(data.courses)) {
        setCustomCourses(data.courses);
      }
    } catch {
      // Pertahankan state terakhir jika offline
    }
  }, [configured]);

  useEffect(() => {
    void loadCustomCourses();
  }, [loadCustomCourses]);

  const catalog = useMemo(
    () => mergeFacultyCatalog(selectedFaculty, customCourses),
    [selectedFaculty, customCourses],
  );
  const curriculum = catalog.semesters.length > 0 ? catalog : null;
  const canManageCurrentFaculty = canManageFacultyAccess(user, selectedFaculty);

  useEffect(() => {
    setSelectedSemesterId("all");
    setSearchQuery("");
  }, [selectedFaculty]);

  function handleFacultyChange(code: FacultyCode) {
    onSelectFaculty(code);
  }

  // Kumpulkan daftar mata kuliah unik sesuai fakultas dan tab semester yang dipilih
  const visibleCourses = useMemo(() => {
    if (!curriculum) return [];

    const codes: string[] = [];
    const seen = new Set<string>();

    const targetSemesters =
      selectedSemesterId === "all"
        ? curriculum.semesters
        : curriculum.semesters.filter((s) => s.id === selectedSemesterId);

    for (const sem of targetSemesters) {
      for (const code of sem.courseCodes) {
        if (!seen.has(code)) {
          seen.add(code);
          codes.push(code);
        }
      }
    }

    const q = searchQuery.trim().toLowerCase();
    return codes
      .map((code) => curriculum.coursesMap[code])
      .filter((item): item is CourseItem => Boolean(item))
      .filter((item) => {
        if (!q) return true;
        return (
          item.code.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q)
        );
      });
  }, [curriculum, selectedSemesterId, searchQuery]);

  async function handleSaveCourse(
    payload: Omit<CustomCourseRecord, "id" | "updatedBy"> & { id?: string },
  ): Promise<{ ok: boolean; error?: string }> {
    if (!canManageFacultyAccess(user, payload.faculty)) {
      return { ok: false, error: `Tidak punya akses ke ${payload.faculty}.` };
    }

    if (!configured) {
      const current = loadDemoCustomCourses();
      const existingIdx = current.findIndex(
        (c) =>
          (payload.id && c.id === payload.id) ||
          (c.faculty === payload.faculty && c.code === payload.code),
      );
      let next: CustomCourseRecord[];
      if (existingIdx >= 0) {
        next = current.map((item, idx) =>
          idx === existingIdx ? { ...item, ...payload, id: item.id } : item,
        );
      } else {
        const created: CustomCourseRecord = {
          id: `course-${Date.now().toString(36)}`,
          ...payload,
        };
        next = [...current, created];
      }
      saveDemoCustomCourses(next);
      setCustomCourses(next);
      setActiveCourse(null);
      return { ok: true };
    }

    const res = await fetch("/api/academic/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Gagal menyimpan materi." };
    }
    await loadCustomCourses();
    setActiveCourse(null);
    return { ok: true };
  }

  async function handleDeleteCustomCourse(courseCode: string) {
    const customId = catalog.customIdsByCode[courseCode];
    if (!customId || !canManageCurrentFaculty) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Hapus materi tambahan ${courseCode}?`)
    ) {
      return;
    }

    if (!configured) {
      const next = loadDemoCustomCourses().filter((c) => c.id !== customId);
      saveDemoCustomCourses(next);
      setCustomCourses(next);
      setActiveCourse(null);
      return;
    }

    const res = await fetch(
      `/api/academic/courses?id=${encodeURIComponent(customId)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      await loadCustomCourses();
      setActiveCourse(null);
    }
  }

  const totalSks = useMemo(
    () => visibleCourses.reduce((sum, c) => sum + c.sks, 0),
    [visibleCourses]
  );

  function handleSelectCourse(course: CourseItem, triggerEl: HTMLButtonElement) {
    lastTriggerRef.current = triggerEl;
    const rect = triggerEl.getBoundingClientRect();
    const xPct = Math.min(90, Math.max(10, ((rect.left + rect.width / 2) / window.innerWidth) * 100));
    const yPct = Math.min(90, Math.max(10, ((rect.top + rect.height / 2) / window.innerHeight) * 100));
    setModalOrigin({ x: Math.round(xPct), y: Math.round(yPct) });
    setActiveCourse(course);
  }

  function handleCloseModal() {
    setActiveCourse(null);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }

  return (
    <section
      id="library"
      className="scroll-mt-24 border-t border-hairline py-20 sm:py-28"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
        {/* Header Seksi */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-subtle block mb-3">
              01 / Pustaka Materi
            </span>
            <h2 className="section-display text-ink">
              Arsip per fakultas dan semester.
            </h2>
          </div>
          <p className="text-[16px] sm:text-[17px] leading-[1.6] text-muted max-w-md">
            Pilih fakultas atau sekolah, saring semester, lalu klik folder mata kuliah untuk
            membuka ringkasan dan tautan Google Drive.
          </p>
        </div>

        {/* Kartu Utama Pustaka */}
        <div className="bg-white border border-hairline rounded-[28px] p-5 sm:p-8 lg:p-10 space-y-8">
          {/* Tingkat 1: Pilihan 13 Fakultas / Sekolah */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                Pilih Fakultas / Sekolah (13)
              </span>
              <span className="font-mono text-[11px] text-subtle">
                Pilihan terakhir tersimpan
              </span>
            </div>

            <div
              className="flex flex-wrap gap-1.5 sm:gap-2"
              role="tablist"
              aria-label="Filter Fakultas atau Sekolah ITB"
            >
              {faculties.map((fac) => {
                const isSelected = fac.code === selectedFaculty;
                return (
                  <button
                    key={fac.code}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleFacultyChange(fac.code)}
                    className={cn(
                      "pressable inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-medium border transition-colors",
                      isSelected
                        ? "bg-ink text-white border-ink"
                        : "bg-canvas text-muted border-hairline hover:border-neutral-300 hover:text-ink"
                    )}
                  >
                    <span>{fac.code}</span>
                  </button>
                );
              })}
            </div>

            {canManageCurrentFaculty ? (
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCourseInit(null);
                    setEditorOpen(true);
                  }}
                  className="pressable inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  Tambah Materi ({selectedFaculty})
                </button>
                <span className="font-mono text-[11px] text-diaBlue">
                  Akses unggah aktif untuk {selectedFaculty}
                </span>
              </div>
            ) : user ? (
              <p className="text-[11px] text-subtle">
                Unggah materi hanya terbuka untuk fakultas sesuai tag akses milikmu.
              </p>
            ) : null}
          </div>

          {/* Tingkat 2: Filter Semester / Jalur + Pencarian */}
          {curriculum ? (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-6 border-t border-hairline">
              {/* Tab Semester */}
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label={`Filter semester ${selectedFaculty}`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedSemesterId === "all"}
                  onClick={() => setSelectedSemesterId("all")}
                  className={cn(
                    "pressable rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors",
                    selectedSemesterId === "all"
                      ? "bg-diaBlue text-white border-diaBlue"
                      : "bg-white text-muted border-hairline hover:border-neutral-300 hover:text-ink"
                  )}
                >
                  Semua
                </button>
                {curriculum.semesters.map((sem) => {
                  const isSelected = selectedSemesterId === sem.id;
                  return (
                    <button
                      key={sem.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedSemesterId(sem.id)}
                      className={cn(
                        "pressable rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors",
                        isSelected
                          ? "bg-diaBlue text-white border-diaBlue"
                          : "bg-white text-muted border-hairline hover:border-neutral-300 hover:text-ink"
                      )}
                    >
                      {sem.label}
                    </button>
                  );
                })}
              </div>

              {/* Input Pencarian */}
              <div className="relative w-full lg:w-80">
                <label htmlFor="course-search-input" className="sr-only">
                  Cari nama atau kode mata kuliah
                </label>
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle" />
                <input
                  id="course-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode atau nama matkul..."
                  className="h-10 w-full rounded-full bg-canvas border border-hairline pl-10 pr-9 text-sm text-ink placeholder:text-subtle focus:border-ink focus:bg-white transition-colors"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Hapus kata kunci pencarian"
                    className="pressable absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full flex items-center justify-center text-subtle hover:text-ink"
                  >
                    <CloseIcon />
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Area Isi: Grid Folder Melayang atau Keadaan Kosong */}
          {!curriculum ? (
            <div className="rounded-2xl bg-canvas border border-hairline px-6 py-16 text-center space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest text-subtle">
                {selectedFaculty}
              </p>
              <h3 className="text-xl sm:text-2xl font-light text-ink">
                Materi belum tersedia
              </h3>
              <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
                Arsip mata kuliah untuk {selectedFaculty} belum diisi. Saat ini data yang tersedia
                adalah STEI-K. Punya catatan atau arsip {selectedFaculty}?
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {canManageCurrentFaculty ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCourseInit(null);
                      setEditorOpen(true);
                    }}
                    className="pressable inline-flex items-center gap-1.5 rounded-full bg-diaBlue px-5 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-[#0247C8]"
                  >
                    <PlusIcon className="h-3.5 w-3.5" />
                    Tambah Materi {selectedFaculty}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => handleFacultyChange("STEI-K")}
                  className="pressable rounded-full bg-ink px-5 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-neutral-800"
                >
                  Lihat Materi STEI-K
                </button>
                <ContactUsButton className="pressable rounded-full bg-white border border-hairline px-5 py-2.5 text-xs sm:text-sm font-medium text-ink hover:border-neutral-300">
                  Kontribusi Materi
                </ContactUsButton>
              </div>
            </div>
          ) : visibleCourses.length === 0 ? (
            <div className="rounded-2xl bg-canvas border border-hairline px-6 py-14 text-center space-y-3">
              <p className="text-base font-medium text-ink">
                Tidak ada mata kuliah yang cocok dengan &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="text-sm text-muted">
                Coba gunakan kode seperti IF1210, MA1101, atau ganti tab semester.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedSemesterId("all");
                  }}
                  className="pressable rounded-full bg-white border border-hairline px-4 py-2 text-xs font-medium text-ink hover:border-neutral-300"
                >
                  Reset filter &amp; pencarian
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Baris Ringkasan Jumlah Matkul & SKS */}
              <div className="flex items-center justify-between text-xs font-mono text-subtle">
                <span className="tabular-nums">
                  {visibleCourses.length} MATA KULIAH &bull; {totalSks} SKS
                </span>
                <span>KLIK FOLDER UNTUK DETAIL</span>
              </div>

              {/* Grid Folder Melayang */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 pt-2">
                {visibleCourses.map((course, idx) => (
                  <CourseFolderCard
                    key={course.code}
                    course={course}
                    index={idx}
                    onSelect={handleSelectCourse}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Detail Mata Kuliah dengan Animasi Spring */}
      <CourseDetailModal
        course={activeCourse}
        faculty={selectedFaculty}
        driveUrl={
          activeCourse ? catalog.driveLinksMap[activeCourse.code] ?? null : null
        }
        originPercent={modalOrigin}
        canEdit={canManageCurrentFaculty}
        canDelete={
          Boolean(
            activeCourse &&
              canManageCurrentFaculty &&
              catalog.customIdsByCode[activeCourse.code],
          )
        }
        onEdit={() => {
          if (!activeCourse) return;
          const matchedCustom = customCourses.find(
            (c) => c.faculty === selectedFaculty && c.code === activeCourse.code,
          );
          setEditingCourseInit({
            id: matchedCustom?.id,
            semesterLabel:
              matchedCustom?.semesterLabel ??
              activeCourse.semester[0] ??
              "Semester 1 (TPB)",
            code: activeCourse.code,
            name: activeCourse.name,
            sks: activeCourse.sks,
            description: activeCourse.description,
            driveUrl: catalog.driveLinksMap[activeCourse.code] ?? null,
          });
          setActiveCourse(null);
          setEditorOpen(true);
        }}
        onDelete={() => {
          if (!activeCourse) return;
          void handleDeleteCustomCourse(activeCourse.code);
        }}
        onClose={handleCloseModal}
      />

      <CourseEditorModal
        open={editorOpen}
        faculty={selectedFaculty}
        initialCourse={editingCourseInit}
        onClose={() => {
          setEditorOpen(false);
          setEditingCourseInit(null);
        }}
        onSave={handleSaveCourse}
      />
    </section>
  );
}
