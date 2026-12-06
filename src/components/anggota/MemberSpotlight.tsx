"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { MemberItem } from "@/data/members";
import { buildInstagramUrl, normalizeInstagramHandle, type CosmeticTagItem } from "@/lib/auth";
import { MemberTagBadges } from "@/components/anggota/MemberTagBadges";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EditIcon,
  UserIcon,
} from "@/components/ui/Icons";

export interface MemberSpotlightProps {
  active: MemberItem;
  prev: MemberItem | null;
  next: MemberItem | null;
  activeIndex: number;
  totalCount: number;
  tagCatalog: readonly CosmeticTagItem[];
  canEditActive: boolean;
  onSelectMember: (memberId: string) => void;
}

const DEFAULT_BG_COLOR = "#524352";
const SWIPE_THRESHOLD_PX = 48;

export function MemberSpotlight({
  active,
  prev,
  next,
  activeIndex,
  totalCount,
  tagCatalog,
  canEditActive,
  onSelectMember,
}: MemberSpotlightProps) {
  const pointerStartRef = useRef<{
    id: number;
    x: number;
    y: number;
  } | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [copiedLine, setCopiedLine] = useState(false);

  const customBgColor = active.bgColor ?? DEFAULT_BG_COLOR;
  const customBgImage =
    active.bgImageUrl !== undefined ? active.bgImageUrl : active.photoUrl;
  const igHandle = active.instagram
    ? normalizeInstagramHandle(active.instagram)
    : null;
  const lineId = active.lineId?.trim() || null;

  function isInteractiveTarget(target: EventTarget | null): boolean {
    return (
      target instanceof HTMLElement &&
      Boolean(target.closest("a, button, input, select, textarea"))
    );
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (isInteractiveTarget(event.target)) return;
    pointerStartRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
    setDragOffsetX(0);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const start = pointerStartRef.current;
    if (!start || start.id !== event.pointerId) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 6) {
      const clamped = Math.max(-64, Math.min(64, deltaX * 0.45));
      setDragOffsetX(clamped);
    }
  }

  function finishPointerGesture(event: React.PointerEvent<HTMLDivElement>) {
    const start = pointerStartRef.current;
    if (!start || start.id !== event.pointerId) return;
    pointerStartRef.current = null;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    setDragOffsetX(0);

    if (
      Math.abs(deltaX) < SWIPE_THRESHOLD_PX ||
      Math.abs(deltaX) <= Math.abs(deltaY) * 1.15
    ) {
      return;
    }

    if (deltaX < 0 && next) {
      onSelectMember(next.id);
    } else if (deltaX > 0 && prev) {
      onSelectMember(prev.id);
    }
  }

  async function handleCopyLineId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedLine(true);
      setTimeout(() => setCopiedLine(false), 1800);
    } catch {
      // Abaikan jika clipboard ditolak
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft" && prev) {
      onSelectMember(prev.id);
    } else if (event.key === "ArrowRight" && next) {
      onSelectMember(next.id);
    }
  }

  return (
    <div
      id="spotlight-anggota"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointerGesture}
      onPointerCancel={() => {
        pointerStartRef.current = null;
        setDragOffsetX(0);
      }}
      aria-roledescription="carousel"
      aria-label="Spotlight anggota Ikasatu ITB. Klik panah atau geser kiri dan kanan."
      className="font-anggota-body relative w-full overflow-hidden border-y border-[#D4CFC5] bg-[#EAE7DF] scroll-mt-24 touch-pan-y select-none focus-visible:outline-2 focus-visible:outline-[#524352] cursor-grab active:cursor-grabbing"
    >
      {/* Gambar Latar Kustom Agak Transparan Menembus Seluruh Kanvas */}
      {customBgImage ? (
        <div
          key={`bg-${active.id}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-member-dissolve"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={customBgImage}
            alt=""
            className="h-full w-full object-cover object-center opacity-[0.34] grayscale-[25%]"
          />
        </div>
      ) : null}

      {/* Lapisan Parchment Terang Agak Transparan (Sisi Kanan) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#ECE9E1]/82"
      />

      {/* Lapisan Kiri Berwarna Kustom + Potongan Diagonal Agak Transparan (Solid, Tanpa Gradient) */}
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none absolute inset-0 transition-colors duration-500 ease-out"
        style={{
          backgroundColor: customBgColor,
          opacity: 0.78,
          clipPath: "polygon(0 0, 62% 0, 38% 100%, 0 100%)",
        }}
      />

      {/* Lapisan Atas Berwarna Kustom untuk Mobile/Tablet (< lg) */}
      <div
        aria-hidden="true"
        className="lg:hidden pointer-events-none absolute inset-x-0 top-0 h-[340px] sm:h-[370px] transition-colors duration-500 ease-out"
        style={{
          backgroundColor: customBgColor,
          opacity: 0.84,
        }}
      />

      {/* Tombol Geser Pinggir Kiri (Icon Only) */}
      {prev ? (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onSelectMember(prev.id)}
          aria-label={`Anggota sebelumnya: ${prev.name}`}
          title={`Sebelumnya: ${prev.name}`}
          className="pressable absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-md border border-white/30 bg-black/15 text-[#FAF7F2] backdrop-blur-sm hover:bg-black/30 transition-colors"
        >
          <ChevronLeftIcon />
        </button>
      ) : null}

      {/* Tombol Geser Pinggir Kanan (Icon Only) */}
      {next ? (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onSelectMember(next.id)}
          aria-label={`Anggota berikutnya: ${next.name}`}
          title={`Berikutnya: ${next.name}`}
          className="pressable absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-md border border-[#3A3538]/20 bg-[#F5F2EC]/80 text-[#352F33] backdrop-blur-sm hover:bg-[#FAF8F4] transition-colors"
        >
          <ChevronRightIcon />
        </button>
      ) : null}

      {/* Konten Utama Full-Bleed dengan Animasi Dissolve Halus */}
      <div
        key={active.id}
        style={
          dragOffsetX !== 0
            ? { transform: `translate3d(${dragOffsetX}px, 0, 0)` }
            : undefined
        }
        className="relative z-10 max-w-[1320px] mx-auto px-14 sm:px-20 lg:px-24 pt-12 sm:pt-16 pb-12 lg:pb-0 min-h-[560px] lg:min-h-[620px] flex flex-col justify-between animate-member-dissolve transition-transform duration-150 ease-out"
      >
        {/* Indikator Urutan Halus & Tombol Edit Profil di Pojok Kanan Atas */}
        <div className="flex items-center justify-end gap-3">
          {canEditActive ? (
            <Link
              href="/profil"
              className="font-anggota-body pressable inline-flex items-center gap-1.5 rounded-full border border-[#3A3538]/20 bg-[#F5F2EC]/90 px-3 py-1 text-[11px] font-medium text-[#2B2529] hover:bg-white transition-colors"
            >
              <EditIcon className="h-3 w-3" />
              <span>Edit Profil</span>
            </Link>
          ) : null}
          <span className="font-anggota-serif text-sm tracking-[0.2em] text-[#F5F2EC]/80 lg:text-[#665E63] tabular-nums">
            {String(activeIndex + 1).padStart(2, "0")} /{" "}
            {String(totalCount).padStart(2, "0")}
          </span>
        </div>

        {/* 3 Zona Komposisi Persis Referensi */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-end flex-1 pt-2">
          {/* Zona Kiri: Tahun Serif + Nama Besar Display Cinzel + Tombol & Label */}
          <div className="lg:col-span-5 lg:self-center lg:pb-16 space-y-6 text-[#FAF7F2]">
            <p className="font-anggota-serif text-2xl sm:text-[28px] font-medium tracking-[0.06em] text-[#FAF7F2]/95 tabular-nums">
              {active.year}
            </p>

            <h2 className="font-anggota-display text-3xl sm:text-5xl lg:text-[54px] font-normal uppercase tracking-[0.06em] leading-[1.12] text-[#FAF7F2] break-words">
              {active.name}
            </h2>

            <div className="flex flex-wrap items-center gap-6 pt-3">
              {active.profileUrl ? (
                <a
                  href={active.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pressable inline-flex h-11 items-center gap-2.5 rounded-[4px] bg-[#FAF7F2]/20 border border-[#FAF7F2]/25 px-6 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF7F2] hover:bg-[#FAF7F2]/30 transition-colors"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 12 12"
                    fill="currentColor"
                    className="h-2.5 w-2.5"
                  >
                    <path d="M2.5 1.75L10 6L2.5 10.25V1.75Z" />
                  </svg>
                  <span>{active.profileLabel ?? "LIHAT PROFIL"}</span>
                </a>
              ) : (
                <a
                  href="#direktori-anggota"
                  className="pressable inline-flex h-11 items-center gap-2.5 rounded-[4px] bg-[#FAF7F2]/20 border border-[#FAF7F2]/25 px-6 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF7F2] hover:bg-[#FAF7F2]/30 transition-colors"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 12 12"
                    fill="currentColor"
                    className="h-2.5 w-2.5"
                  >
                    <path d="M2.5 1.75L10 6L2.5 10.25V1.75Z" />
                  </svg>
                  <span>
                    {active.roleType === "pj" ? "PJ ANGKATAN" : "ANGGOTA BIASA"}
                  </span>
                </a>
              )}

              <span className="font-anggota-body text-xs font-medium uppercase tracking-[0.18em] text-[#FAF7F2]/90">
                {active.faculty} &middot; ANGKATAN 2026
              </span>
            </div>
          </div>

          {/* Zona Tengah: Potret Berdiri Tepat di Garis Diagonal */}
          <div className="lg:col-span-3 flex justify-center self-end">
            <div className="relative w-full max-w-[260px] sm:max-w-[290px] lg:max-w-none aspect-[3/4] lg:h-[500px] flex items-end justify-center overflow-hidden">
              {active.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={active.photoUrl}
                  alt={active.photoAlt ?? active.name}
                  className="h-full w-full object-cover object-top drop-shadow-[0_24px_38px_rgba(30,22,30,0.28)]"
                />
              ) : (
                <div className="h-[340px] lg:h-[460px] w-full rounded-t-[140px] border border-b-0 border-[#FAF7F2]/35 bg-[#F4F1EA]/65 backdrop-blur-sm flex flex-col items-center justify-center gap-3 px-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#524352]/25 bg-[#FAF8F4]/80 text-[#6F656B]">
                    <UserIcon className="h-9 w-9" strokeWidth={1.3} />
                  </div>
                  <span className="font-anggota-serif italic text-sm tracking-wide text-[#5B5258]">
                    {active.isExample
                      ? "Placeholder Foto Potret"
                      : "Foto belum tersedia"}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Zona Kanan: Kutipan Puitis, Paragraf Bio, dan Metadata Inline */}
          <div className="lg:col-span-4 lg:self-center lg:pb-16 space-y-5 text-[#352F33]">
            <blockquote className="font-anggota-serif text-lg sm:text-xl italic leading-relaxed text-[#352F33]">
              &ldquo; {active.quote} &rdquo;
            </blockquote>

            <p className="font-anggota-body text-sm sm:text-[15px] font-light leading-[1.8] text-[#4C4549] max-w-prose">
              {active.bio}
            </p>

            <dl className="pt-2 space-y-1.5 text-xs sm:text-[13.5px] font-anggota-body select-text">
              <div className="flex items-baseline gap-2.5">
                <dt className="font-semibold text-[#2B2529] shrink-0">Nama:</dt>
                <dd className="text-[#4F484C] font-medium">{active.name}</dd>
              </div>
              <div className="flex items-baseline gap-2.5">
                <dt className="font-semibold text-[#2B2529] shrink-0">
                  Fakultas / Prodi:
                </dt>
                <dd className="text-[#4F484C]">
                  {active.faculty} &mdash; {active.major}
                </dd>
              </div>
              <div className="flex items-baseline gap-2.5">
                <dt className="font-semibold text-[#2B2529] shrink-0">Peran:</dt>
                <dd className="text-[#4F484C]">
                  {active.roleType === "pj"
                    ? "PJ (Penanggung Jawab)"
                    : "Anggota Biasa"}
                </dd>
              </div>
              {(igHandle || lineId) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <dt className="font-semibold text-[#2B2529] shrink-0">Kontak:</dt>
                  <dd className="flex flex-wrap items-center gap-1.5">
                    {igHandle ? (
                      <a
                        href={buildInstagramUrl(igHandle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pressable inline-flex items-center rounded-full border border-[#3A3538]/20 bg-[#F5F2EC]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#2B2529] hover:bg-white"
                      >
                        IG @{igHandle}
                      </a>
                    ) : null}
                    {lineId ? (
                      <button
                        type="button"
                        onClick={() => void handleCopyLineId(lineId)}
                        title="Salin ID LINE"
                        className="pressable inline-flex items-center gap-1 rounded-full border border-[#3A3538]/20 bg-[#F5F2EC]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#2B2529] hover:bg-white"
                      >
                        {copiedLine ? (
                          <>
                            <CheckIcon className="h-3 w-3" />
                            <span>LINE Tersalin</span>
                          </>
                        ) : (
                          <span>LINE: {lineId}</span>
                        )}
                      </button>
                    ) : null}
                  </dd>
                </div>
              )}
            </dl>

            <MemberTagBadges
              cosmeticSlugs={active.cosmeticTags}
              accessTags={active.accessTags}
              tagCatalog={tagCatalog}
              variant="spotlight"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
