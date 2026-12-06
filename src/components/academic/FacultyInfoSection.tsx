"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { faculties, getFacultyByCode, type FacultyCode } from "@/data/faculties";
import { canManageFacultyAccess } from "@/lib/auth";
import {
  loadDemoFacultyOverrides,
  mergeFacultyInfo,
  saveDemoFacultyOverrides,
  type FacultyOverrideRecord,
} from "@/lib/contentStore";
import { useAuth } from "@/components/auth/AuthProvider";
import { FacultyEditorModal } from "@/components/academic/FacultyEditorModal";
import { EditIcon, ExternalArrowIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

export interface FacultyInfoSectionProps {
  selectedFaculty: FacultyCode;
  onSelectFaculty: (code: FacultyCode) => void;
}

export function FacultyInfoSection({
  selectedFaculty,
  onSelectFaculty,
}: FacultyInfoSectionProps) {
  const { configured, user } = useAuth();
  const [overrides, setOverrides] = useState<FacultyOverrideRecord[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);

  const loadOverrides = useCallback(async () => {
    if (!configured) {
      setOverrides(loadDemoFacultyOverrides());
      return;
    }
    try {
      const res = await fetch("/api/academic/faculties", { cache: "no-store" });
      const data = (await res.json()) as {
        configured?: boolean;
        overrides?: FacultyOverrideRecord[];
      };
      if (res.ok && data.configured && Array.isArray(data.overrides)) {
        setOverrides(data.overrides);
      }
    } catch {
      // Pertahankan state terakhir
    }
  }, [configured]);

  useEffect(() => {
    void loadOverrides();
  }, [loadOverrides]);

  const overrideByCode = useMemo(
    () => new Map(overrides.map((o) => [o.faculty, o])),
    [overrides],
  );
  const activeFaculty = mergeFacultyInfo(
    getFacultyByCode(selectedFaculty),
    overrideByCode.get(selectedFaculty),
  );
  const canEditFacultyInfo = canManageFacultyAccess(user, selectedFaculty);

  async function handleSaveOverride(
    record: FacultyOverrideRecord,
  ): Promise<{ ok: boolean; error?: string }> {
    if (!canManageFacultyAccess(user, record.faculty)) {
      return { ok: false, error: `Tidak punya akses ke ${record.faculty}.` };
    }

    if (!configured) {
      const current = loadDemoFacultyOverrides();
      const exists = current.some((o) => o.faculty === record.faculty);
      const next = exists
        ? current.map((o) => (o.faculty === record.faculty ? record : o))
        : [...current, record];
      saveDemoFacultyOverrides(next);
      setOverrides(next);
      return { ok: true };
    }

    const res = await fetch("/api/academic/faculties", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Gagal menyimpan info fakultas." };
    }
    await loadOverrides();
    return { ok: true };
  }

  return (
    <section
      id="fakultas"
      className="scroll-mt-24 border-t border-hairline py-20 sm:py-28"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
        {/* Header Seksi */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-subtle block mb-3">
              02 / Fakultas &amp; Jurusan
            </span>
            <h2 className="section-display text-ink">
              Mengenal fakultas dan program studi.
            </h2>
          </div>
          <p className="text-[16px] sm:text-[17px] leading-[1.6] text-muted max-w-md">
            Ringkasan fakultas/sekolah dan tautan resmi program studi Institut Teknologi Bandung.
          </p>
        </div>

        {/* Kartu Info Fakultas */}
        <div className="bg-white border border-hairline rounded-[28px] p-5 sm:p-8 lg:p-10 space-y-8">
          {/* Pemilih Cepat Fakultas (Sinkron dengan Pustaka) */}
          <div className="flex flex-wrap gap-1.5 sm:gap-2" role="tablist" aria-label="Pilih informasi fakultas">
            {faculties.map((fac) => {
              const isSelected = fac.code === selectedFaculty;
              return (
                <button
                  key={fac.code}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectFaculty(fac.code)}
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

          {/* Detail Fakultas Terpilih */}
          <div className="pt-6 border-t border-hairline grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full bg-canvas border border-hairline px-3 py-1 font-mono text-xs font-medium text-ink">
                  {activeFaculty.code}
                </span>
                {canEditFacultyInfo ? (
                  <button
                    type="button"
                    onClick={() => setEditorOpen(true)}
                    className="pressable inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
                  >
                    <EditIcon className="h-3.5 w-3.5" />
                    Edit Pengenalan {activeFaculty.code}
                  </button>
                ) : null}
              </div>
              <h3 className="text-2xl sm:text-3xl font-light tracking-[-0.03em] leading-snug text-ink">
                {activeFaculty.fullName}
              </h3>
              {activeFaculty.description ? (
                <p className="text-[15px] sm:text-base leading-relaxed text-muted">
                  {activeFaculty.description}
                </p>
              ) : (
                <p className="text-[15px] leading-relaxed text-subtle">
                  Deskripsi dan daftar program studi untuk {activeFaculty.code} belum diverifikasi
                  dari sumber resmi.
                </p>
              )}
            </div>

            {/* Daftar Program Studi & Tombol Info Selengkapnya */}
            <div className="lg:col-span-7">
              {activeFaculty.programs.length > 0 ? (
                <div className="space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                    Program Studi Sarjana ({activeFaculty.programs.length})
                  </p>
                  <div className="divide-y divide-hairline rounded-2xl bg-canvas border border-hairline overflow-hidden">
                    {activeFaculty.programs.map((program) => (
                      <div
                        key={program.name}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-canvas"
                      >
                        <div className="space-y-1">
                          <h4 className="text-base sm:text-lg font-medium text-ink">
                            {program.name}
                          </h4>
                          <p className="font-mono text-[11px] text-subtle break-all">
                            {program.officialUrl}
                          </p>
                        </div>

                        <a
                          href={program.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="pressable inline-flex items-center justify-center gap-1.5 rounded-full bg-white border border-hairline px-4 py-2 text-xs sm:text-sm font-medium text-ink hover:border-ink shrink-0"
                        >
                          <span>Info selengkapnya</span>
                          <ExternalArrowIcon />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-canvas border border-hairline p-6 sm:p-8 space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                    BELUM TERVERIFIKASI
                  </p>
                  <p className="text-sm sm:text-base text-muted leading-relaxed">
                    Daftar program studi dan tautan resmi ITB untuk {activeFaculty.code} akan
                    ditambahkan setelah diverifikasi oleh pengurus.
                  </p>
                  <div className="pt-1 flex flex-wrap gap-2">
                    {canEditFacultyInfo ? (
                      <button
                        type="button"
                        onClick={() => setEditorOpen(true)}
                        className="pressable inline-flex items-center gap-1.5 rounded-full bg-diaBlue px-4 py-2 text-xs font-medium text-white hover:bg-[#0247C8]"
                      >
                        <EditIcon className="h-3.5 w-3.5" />
                        Isi Pengenalan {activeFaculty.code}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => onSelectFaculty("STEI-K")}
                      className="pressable rounded-full bg-white border border-hairline px-4 py-2 text-xs font-medium text-ink hover:border-neutral-300"
                    >
                      Lihat contoh terisi (STEI-K)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <FacultyEditorModal
        open={editorOpen}
        faculty={activeFaculty}
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveOverride}
      />
    </section>
  );
}
