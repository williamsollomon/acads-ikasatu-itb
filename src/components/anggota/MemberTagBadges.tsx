"use client";

import {
  COSMETIC_TAG_TONE_META,
  normalizeCosmeticTagsFromCatalog,
  type AccessTag,
  type CosmeticTagItem,
} from "@/lib/auth";
import { cn } from "@/lib/utils";

interface MemberTagBadgesProps {
  cosmeticSlugs?: readonly string[];
  accessTags?: readonly AccessTag[];
  tagCatalog: readonly CosmeticTagItem[];
  variant?: "spotlight" | "card";
  isSelectedCard?: boolean;
}

export function MemberTagBadges({
  cosmeticSlugs,
  accessTags,
  tagCatalog,
  variant = "card",
  isSelectedCard = false,
}: MemberTagBadgesProps) {
  const cosmeticItems = normalizeCosmeticTagsFromCatalog(cosmeticSlugs, tagCatalog);
  const accessList = accessTags ?? [];

  const uniqueFaculties: string[] = [];
  const uniqueMajors: string[] = [];

  for (const tag of accessList) {
    if (tag.faculty && !uniqueFaculties.includes(tag.faculty)) {
      uniqueFaculties.push(tag.faculty);
    }
    const cleanMajor = tag.major?.trim();
    if (cleanMajor && !uniqueMajors.includes(cleanMajor)) {
      uniqueMajors.push(cleanMajor);
    }
  }

  if (
    cosmeticItems.length === 0 &&
    uniqueFaculties.length === 0 &&
    uniqueMajors.length === 0
  ) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1.5",
        variant === "spotlight" ? "pt-1" : "pt-1.5"
      )}
    >
      {/* Tag Fakultas / Sekolah */}
      {uniqueFaculties.map((faculty) => (
        <span
          key={`fac-${faculty}`}
          title={`Fakultas / Sekolah: ${faculty}`}
          className={cn(
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-medium uppercase tracking-wider",
            isSelectedCard
              ? "bg-white/15 text-white border-white/25"
              : "bg-[#F1F3F7] text-[#334155] border-[#DCE1EA]"
          )}
        >
          {faculty}
        </span>
      ))}

      {/* Tag Jurusan / Program Studi */}
      {uniqueMajors.map((major) => (
        <span
          key={`maj-${major}`}
          title={`Jurusan / Program Studi: ${major}`}
          className={cn(
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-medium",
            variant === "spotlight" ? "font-anggota-body" : "",
            isSelectedCard
              ? "bg-white/10 text-white/90 border-white/20"
              : "bg-[#F2F4F2] text-[#3B4B44] border-[#DCE2DE]"
          )}
        >
          {major}
        </span>
      ))}

      {/* Tag Biasa (Tampilan) */}
      {cosmeticItems.map((tag) => (
        <span
          key={tag.slug}
          className={cn(
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-medium tracking-wide",
            variant === "spotlight" ? "font-anggota-body" : "",
            isSelectedCard
              ? "bg-white/15 text-white border-white/25"
              : COSMETIC_TAG_TONE_META[tag.tone]?.badgeClass ??
                COSMETIC_TAG_TONE_META.stone.badgeClass
          )}
        >
          #{tag.label}
        </span>
      ))}
    </div>
  );
}
