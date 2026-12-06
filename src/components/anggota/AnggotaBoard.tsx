"use client";

import { useMemo, useState } from "react";
import type { MemberItem, MemberRoleType } from "@/data/members";
import { siteConfig } from "@/data/site";
import { canEditMemberProfile, normalizeInstagramHandle, type CosmeticTagItem } from "@/lib/auth";
import {
  filterAndGroupMembers,
  getAdjacentMembers,
} from "@/lib/members";
import { useAuth } from "@/components/auth/AuthProvider";
import { MemberSpotlight } from "@/components/anggota/MemberSpotlight";
import { MemberTagBadges } from "@/components/anggota/MemberTagBadges";
import { CloseIcon, SearchIcon, UserIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

export interface AnggotaBoardProps {
  items: readonly MemberItem[];
}

interface MemberDirectoryCardProps {
  member: MemberItem;
  tagCatalog: readonly CosmeticTagItem[];
  isSelected: boolean;
  onSelect: (memberId: string) => void;
}

function MemberDirectoryCard({
  member,
  tagCatalog,
  isSelected,
  onSelect,
}: MemberDirectoryCardProps) {
  const isPj = member.roleType === "pj";
  const igHandle = member.instagram
    ? normalizeInstagramHandle(member.instagram)
    : null;
  const lineId = member.lineId?.trim() || null;

  return (
    <button
      type="button"
      onClick={() => onSelect(member.id)}
      aria-pressed={isSelected}
      className={cn(
        "pressable group text-left rounded-[24px] border p-4 sm:p-5 transition-all flex items-start gap-4",
        isSelected
          ? "bg-ink border-ink text-white shadow-lift"
          : "bg-white border-hairline text-ink hover:border-neutral-300 shadow-subtle"
      )}
    >
      {/* Avatar / Foto Ringkas */}
      <div
        className={cn(
          "relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border",
          isSelected ? "border-white/20 bg-white/10" : "border-hairline bg-canvas"
        )}
      >
        {member.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.photoUrl}
            alt={member.photoAlt ?? member.name}
            loading="lazy"
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <UserIcon
              className={cn(
                "h-6 w-6",
                isSelected ? "text-white/75" : "text-subtle"
              )}
            />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            {isPj ? (
              <span className="rounded-full bg-diaBlue px-2 py-0.5 font-mono text-[10px] font-medium text-white">
                PJ
              </span>
            ) : null}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
                isSelected
                  ? "bg-white/15 text-white"
                  : "bg-canvas border border-hairline text-muted"
              )}
            >
              {member.faculty}
            </span>
          </div>
          <span
            className={cn(
              "font-mono text-[11px]",
              isSelected ? "text-white/75" : "text-subtle"
            )}
          >
            Angkatan 2026
          </span>
        </div>

        <h4 className="text-base font-medium leading-snug truncate">
          {member.name}
        </h4>

        <p
          className={cn(
            "text-xs truncate",
            isSelected ? "text-white/75" : "text-muted"
          )}
        >
          {member.major}
        </p>

        {(igHandle || lineId) && (
          <p
            className={cn(
              "text-[11px] font-mono truncate",
              isSelected ? "text-white/75" : "text-subtle"
            )}
          >
            {[igHandle ? `IG @${igHandle}` : null, lineId ? `LINE ${lineId}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}

        <MemberTagBadges
          cosmeticSlugs={member.cosmeticTags}
          accessTags={member.accessTags}
          tagCatalog={tagCatalog}
          variant="card"
          isSelectedCard={isSelected}
        />
      </div>
    </button>
  );
}

export function AnggotaBoard({ items }: AnggotaBoardProps) {
  const { user, membersList, tagCatalog } = useAuth();
  const resolvedItems = membersList.length > 0 ? membersList : items;

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<MemberRoleType | "all">("all");
  const [activeMemberId, setActiveMemberId] = useState<string>(
    resolvedItems[0]?.id ?? ""
  );

  const yearGroups = useMemo(
    () => filterAndGroupMembers(resolvedItems, searchQuery, "all", roleFilter),
    [resolvedItems, searchQuery, roleFilter]
  );

  const flatFilteredMembers = useMemo(
    () => yearGroups.flatMap((group) => group.items),
    [yearGroups]
  );

  const { active, prev, next } = useMemo(
    () => getAdjacentMembers(flatFilteredMembers, activeMemberId),
    [flatFilteredMembers, activeMemberId]
  );

  const activeIndex = useMemo(() => {
    if (!active) return 0;
    const idx = flatFilteredMembers.findIndex((m) => m.id === active.id);
    return idx >= 0 ? idx : 0;
  }, [flatFilteredMembers, active]);

  const hasExampleItems = useMemo(
    () => resolvedItems.some((item) => item.isExample),
    [resolvedItems]
  );

  const trimmedQuery = searchQuery.trim();

  function handleSelectAndScroll(memberId: string) {
    setActiveMemberId(memberId);
    const spotlightEl = document.getElementById("spotlight-anggota");
    if (spotlightEl) {
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      spotlightEl.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  function handleResetFilters() {
    setSearchQuery("");
    setRoleFilter("all");
  }

  return (
    <div>
      {/* Hero + Search Bar + Filter Tahun & Peran (Tema Standar Website) */}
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
                Ikasatu ITB &bull; Anggota
              </span>
            </div>

            <h1 className="hero-display uppercase text-ink mb-5">
              ANGGOTA IKASATU
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-muted max-w-xl mx-auto mb-9">
              Penanggungjawab (Pj) dan Anggota Ikatan Alumni Santo Thomas 1 ITB Angkatan 2026
            </p>

            {/* Search Bar */}
            <div className="relative max-w-xl mx-auto">
              <label htmlFor="anggota-search-input" className="sr-only">
                Cari nama, fakultas, prodi/jurusan, atau tag
              </label>
              <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle" />
              <input
                id="anggota-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, fakultas, prodi/jurusan, atau tag..."
                className="h-12 w-full rounded-full bg-white border border-hairline pl-11 pr-11 text-sm sm:text-[15px] text-ink placeholder:text-subtle shadow-subtle focus:border-ink transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian anggota"
                  className="pressable absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-canvas text-subtle hover:text-ink"
                >
                  <CloseIcon />
                </button>
              ) : null}
            </div>

            {/* Filter Peran (Tanpa Filter Tahun karena Khusus Angkatan 2026) */}
            <div className="mt-5 flex flex-col items-center gap-2.5">
              <div
                className="flex flex-wrap items-center justify-center gap-1.5"
                role="tablist"
                aria-label="Filter peran anggota"
              >
                {(
                  [
                    { id: "all", label: "Semua Peran" },
                    { id: "pj", label: "PJ Angkatan" },
                    { id: "anggota", label: "Anggota Biasa" },
                  ] as const
                ).map((roleOption) => {
                  const isSelected = roleFilter === roleOption.id;
                  return (
                    <button
                      key={roleOption.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setRoleFilter(roleOption.id)}
                      className={cn(
                        "pressable rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors",
                        isSelected
                          ? "bg-ink text-white border-ink"
                          : "bg-white text-muted border-hairline hover:border-neutral-300 hover:text-ink"
                      )}
                    >
                      {roleOption.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Display Spotlight (Tema & Font Referensi) + Direktori Standar */}
      {resolvedItems.length === 0 ? (
        <section className="border-t border-hairline py-14 sm:py-20">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
            <div className="rounded-[28px] bg-white border border-hairline px-6 py-16 text-center space-y-4 max-w-2xl mx-auto">
              <h2 className="text-xl sm:text-2xl font-light text-ink">
                Belum ada data anggota
              </h2>
              <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
                Profil anggota Ikasatu ITB akan tampil di sini setelah ditambahkan oleh pengurus.
              </p>
            </div>
          </div>
        </section>
      ) : !active ? (
        <section className="border-t border-hairline py-14 sm:py-20">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
            <div className="rounded-[28px] bg-white border border-hairline px-6 py-16 text-center space-y-4 max-w-2xl mx-auto">
              <h2 className="text-xl sm:text-2xl font-light text-ink">
                Tidak ada anggota ditemukan
              </h2>
              <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
                {trimmedQuery
                  ? `Tidak ditemukan anggota untuk kata kunci "${trimmedQuery}".`
                  : "Tidak ada anggota pada filter yang dipilih."}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="pressable inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
                >
                  Reset pencarian
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Display Anggota (Font & Tema Unik Persis Referensi) */}
          <MemberSpotlight
            active={active}
            prev={prev}
            next={next}
            activeIndex={activeIndex}
            totalCount={flatFilteredMembers.length}
            tagCatalog={tagCatalog}
            canEditActive={canEditMemberProfile(user, active.id)}
            onSelectMember={setActiveMemberId}
          />

          {/* Direktori Anggota per Tahun (Tema Standar Website) */}
          <section className="py-14 sm:py-20">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-12">
              {hasExampleItems ? (
                <div className="rounded-2xl bg-white border border-hairline px-4 py-3 text-xs sm:text-sm text-muted">
                  Entri bertanda <strong className="font-medium text-ink">(Contoh)</strong> merupakan
                  placeholder. Ganti atau tambahkan profil PJ &amp; anggota asli (termasuk{" "}
                  <code className="font-mono text-xs text-ink">bgColor</code> &amp;{" "}
                  <code className="font-mono text-xs text-ink">bgImageUrl</code>) di{" "}
                  <code className="font-mono text-xs text-ink">src/data/members.ts</code>.
                </div>
              ) : null}

              <div id="direktori-anggota" className="space-y-14 scroll-mt-24">
                {yearGroups.map((group) => (
                  <div key={group.year} className="space-y-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-hairline pb-4">
                      <h2 className="section-display text-ink tabular-nums">
                        Angkatan {group.year}
                      </h2>
                      <span className="font-mono text-xs uppercase tracking-wider text-subtle tabular-nums">
                        {group.pjItems.length} PJ &middot; {group.regularItems.length} anggota
                      </span>
                    </div>

                    {group.pjItems.length > 0 ? (
                      <div className="space-y-4">
                        <h3 className="font-mono text-xs uppercase tracking-widest text-diaBlue font-medium">
                          Penanggung Jawab (PJ)
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                          {group.pjItems.map((member) => (
                            <MemberDirectoryCard
                              key={member.id}
                              member={member}
                              tagCatalog={tagCatalog}
                              isSelected={member.id === active.id}
                              onSelect={handleSelectAndScroll}
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {group.regularItems.length > 0 ? (
                      <div className="space-y-4">
                        <h3 className="font-mono text-xs uppercase tracking-widest text-subtle">
                          Anggota Biasa
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                          {group.regularItems.map((member) => (
                            <MemberDirectoryCard
                              key={member.id}
                              member={member}
                              tagCatalog={tagCatalog}
                              isSelected={member.id === active.id}
                              onSelect={handleSelectAndScroll}
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
