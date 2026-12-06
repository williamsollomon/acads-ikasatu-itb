"use client";

import { useMemo, useState } from "react";
import type { AchievementItem } from "@/data/achievements";
import { siteConfig } from "@/data/site";
import { filterAndGroupAchievements } from "@/lib/achievements";
import { AchievementCard } from "@/components/achievements/AchievementCard";
import { CloseIcon, SearchIcon, TrophyIcon } from "@/components/ui/Icons";

export interface AchievementsBoardProps {
  items: readonly AchievementItem[];
}

export function AchievementsBoard({ items }: AchievementsBoardProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const yearGroups = useMemo(
    () => filterAndGroupAchievements(items, searchQuery),
    [items, searchQuery]
  );

  const hasExampleItems = useMemo(
    () => items.some((item) => item.isExample),
    [items]
  );

  const trimmedQuery = searchQuery.trim();

  return (
    <div>
      {/* Hero + Search Bar Terpusat */}
      <section className="pt-28 sm:pt-40 pb-14 sm:pb-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-hairline mb-8 shadow-subtle">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={siteConfig.media.itbLogo}
                alt={siteConfig.media.itbLogoAlt}
                width={18}
                height={18}
                className="h-[18px] w-[18px] object-contain"
              />
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Ikasatu ITB &bull; Achievements
              </span>
            </div>

            <h1 className="hero-display uppercase text-ink mb-5">
              IKASATU ACHIEVEMENTS
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-muted max-w-xl mx-auto mb-9">
              Catatan pencapaian dan prestasi anggota Ikatan Alumni Santo Thomas 1 di Institut
              Teknologi Bandung.
            </p>

            {/* Search Bar */}
            <div className="relative max-w-xl mx-auto">
              <label htmlFor="achievements-search-input" className="sr-only">
                Cari nama pencapaian, anggota, atau tahun
              </label>
              <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle" />
              <input
                id="achievements-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama pencapaian, anggota, atau tahun..."
                className="h-12 w-full rounded-full bg-white border border-hairline pl-11 pr-11 text-sm sm:text-[15px] text-ink placeholder:text-subtle shadow-subtle focus:border-ink transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian prestasi"
                  className="pressable absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-canvas text-subtle hover:text-ink"
                >
                  <CloseIcon />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Daftar Pencapaian Dikelompokkan per Tahun */}
      <section className="border-t border-hairline py-14 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-14">
          {hasExampleItems && items.length > 0 ? (
            <div className="rounded-2xl bg-white border border-hairline px-4 py-3 text-xs sm:text-sm text-muted flex flex-wrap items-center justify-between gap-2">
              <span>
                Entri bertanda <strong className="font-medium text-ink">[Contoh]</strong> merupakan
                placeholder. Ganti atau tambahkan data prestasi asli di{" "}
                <code className="font-mono text-xs text-ink">src/data/achievements.ts</code>.
              </span>
            </div>
          ) : null}

          {items.length === 0 ? (
            <div className="rounded-[28px] bg-white border border-hairline px-6 py-16 text-center space-y-4 max-w-2xl mx-auto">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas border border-hairline text-subtle">
                <TrophyIcon />
              </div>
              <h2 className="text-xl sm:text-2xl font-light text-ink">
                Belum ada data prestasi
              </h2>
              <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
                Daftar pencapaian anggota Ikasatu ITB akan tampil di sini setelah ditambahkan oleh
                pengurus.
              </p>
              <div className="pt-2">
                <a
                  href={siteConfig.contactUs.href}
                  className="pressable inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
                >
                  {siteConfig.contactUs.label}
                </a>
              </div>
            </div>
          ) : yearGroups.length === 0 ? (
            <div className="rounded-[28px] bg-white border border-hairline px-6 py-16 text-center space-y-4 max-w-2xl mx-auto">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas border border-hairline text-subtle">
                <TrophyIcon />
              </div>
              <h2 className="text-xl sm:text-2xl font-light text-ink">
                Tidak ada pencapaian ditemukan
              </h2>
              <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
                Tidak ditemukan hasil untuk kata kunci &ldquo;{trimmedQuery}&rdquo;. Coba cari
                dengan nama pencapaian, nama anggota, atau tahun lain.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="pressable inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
                >
                  Reset pencarian
                </button>
              </div>
            </div>
          ) : (
            yearGroups.map((group) => (
              <div key={group.year} className="space-y-6 sm:space-y-8">
                <div className="flex items-baseline justify-between gap-4 border-b border-hairline pb-4">
                  <h2 className="section-display text-ink tabular-nums">
                    {group.year}
                  </h2>
                  <span className="font-mono text-xs uppercase tracking-wider text-subtle tabular-nums">
                    {group.items.length} pencapaian
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {group.items.map((item) => (
                    <AchievementCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
