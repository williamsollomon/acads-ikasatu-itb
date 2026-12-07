"use client";

import { useState } from "react";
import { siteConfig } from "@/data/site";
import { isAdmin } from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSiteMedia } from "@/components/layout/SiteMediaProvider";
import { EditIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

type PreviewTabId = "pustaka" | "fakultas" | "kalkulator";

interface PreviewTab {
  id: PreviewTabId;
  label: string;
  url: string;
  eyebrow: string;
  title: string;
  summary: string;
  ctaLabel: string;
  ctaHref: string;
  meta: string;
}

const previewTabs: PreviewTab[] = [
  {
    id: "pustaka",
    label: "Pustaka",
    url: "acads://ikasatu.itb/library",
    eyebrow: "01 / ARSIP MATA KULIAH",
    title: "Folder materi per fakultas dan semester.",
    summary:
      "Akses catatan, latihan soal, dan arsip kuliah untuk 13 fakultas dan sekolah di ITB.",
    ctaLabel: "Lompat ke Pustaka",
    ctaHref: "#library",
    meta: "13 FAKULTAS",
  },
  {
    id: "fakultas",
    label: "Fakultas",
    url: "acads://ikasatu.itb/faculties",
    eyebrow: "02 / PROGRAM STUDI",
    title: "Mengenal jurusan dan rujukan resmi ITB.",
    summary:
      "Ringkasan fakultas/sekolah dan daftar program studi sarjana yang ditautkan langsung ke halaman resmi itb.ac.id.",
    ctaLabel: "Lihat Info Fakultas",
    ctaHref: "#fakultas",
    meta: "DATA TERVERIFIKASI • TANPA KARANGAN",
  },
  {
    id: "kalkulator",
    label: "Kalkulator",
    url: "acads://ikasatu.itb/ipk",
    eyebrow: "03 / PERENCANAAN STUDI",
    title: "Hitung IP semester dan IPK langsung di browser.",
    summary:
      "Mendukung pemisahan jalur alternatif Semester 2 IF dan STI untuk STEI-K, skala indeks A hingga E, dan penyimpanan lokal tanpa perlu login.",
    ctaLabel: "Buka Kalkulator IPK",
    ctaHref: "#kalkulator",
    meta: "LOCALSTORAGE • TANPA AKUN",
  },
];

export function HeroPreviewWindow() {
  const { user } = useAuth();
  const { media, openMediaEditor } = useSiteMedia();
  const adminMode = isAdmin(user);
  const [activeId, setActiveId] = useState<PreviewTabId>("pustaka");
  const activeTab = previewTabs.find((t) => t.id === activeId) ?? previewTabs[0];

  return (
    <div className="mt-12 sm:mt-16 mx-auto max-w-6xl bg-white/90 backdrop-blur-2xl border border-hairline rounded-2xl sm:rounded-[26px] shadow-window overflow-hidden">
      {/* Browser Top Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-hairline bg-white/85">
        {/* macOS Traffic Lights */}
        <div className="flex items-center gap-2" aria-hidden="true">
          <span className="w-3 h-3 rounded-full bg-[#ff5f57] border border-black/5" />
          <span className="w-3 h-3 rounded-full bg-[#febc2e] border border-black/5" />
          <span className="w-3 h-3 rounded-full bg-[#28c840] border border-black/5" />
        </div>

        {/* Interactive Tabs */}
        <div
          className="flex items-center bg-canvas border border-hairline rounded-full p-1"
          role="tablist"
          aria-label="Ringkasan fitur Acads Ikasatu ITB"
        >
          {previewTabs.map((tab) => {
            const isSelected = tab.id === activeId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveId(tab.id)}
                className={cn(
                  "pressable px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap",
                  isSelected
                    ? "bg-ink text-white"
                    : "text-muted hover:text-ink"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* URL Pill */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-canvas border border-hairline text-[11px] font-mono text-subtle">
          <span className="w-1.5 h-1.5 rounded-full bg-diaBlue" aria-hidden="true" />
          <span>{activeTab.url}</span>
        </div>
      </div>

      {/* Window Viewport: Left Group Photo | Right Context Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px] sm:min-h-[430px]">
        {/* Left: Foto Grup Cam William Jernih */}
        <div className="lg:col-span-7 relative min-h-[260px] sm:min-h-[340px] border-b lg:border-b-0 lg:border-r border-hairline bg-ink overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={media.heroPhotoUrl}
            alt={siteConfig.media.heroPhotoAlt}
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
            {media.heroPhotoCaption ? (
              <span className="rounded-full bg-white/90 backdrop-blur-md border border-hairline px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-ink">
                {media.heroPhotoCaption}
              </span>
            ) : (
              <span />
            )}
            {adminMode ? (
              <button
                type="button"
                onClick={() => openMediaEditor("heroPhoto")}
                className="pressable inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-md border border-hairline px-3 py-1 text-[11px] font-medium text-ink shadow-subtle hover:border-ink"
              >
                <EditIcon className="h-3 w-3" />
                <span>Edit Foto</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Right: Panel Ringkasan Interaktif */}
        <div className="lg:col-span-5 p-6 sm:p-8 bg-canvas/90 flex flex-col justify-between gap-6 text-left">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-diaBlue font-medium">
                {activeTab.eyebrow}
              </span>
              <span className="font-mono text-[11px] text-subtle">ITB</span>
            </div>

            <h2 className="text-2xl sm:text-[28px] font-light tracking-[-0.03em] leading-[1.15] text-ink">
              {activeTab.title}
            </h2>

            <p className="text-sm sm:text-[15px] leading-relaxed text-muted">
              {activeTab.summary}
            </p>
          </div>

          <div className="space-y-4">
            <a
              href={activeTab.ctaHref}
              className="pressable inline-flex items-center justify-center rounded-full bg-ink px-5 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-neutral-800"
            >
              {activeTab.ctaLabel}
            </a>

            <div className="pt-4 border-t border-hairline flex items-center justify-between text-[10px] font-mono text-subtle">
              <span>{activeTab.meta}</span>
              <span>IKASATU ITB</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
