"use client";

import {
  normalizeCosmeticTagsFromCatalog,
  type AccessTag,
  type CosmeticTagItem,
  type CosmeticTagTone,
} from "@/lib/auth";
import { cn } from "@/lib/utils";

const COSMETIC_TONE_CLASSES: Record<CosmeticTagTone, string> = {
  rose: "bg-[#FCECEF] text-[#7D293B] border-[#F0CCD4]",
  amber: "bg-[#FBF3DC] text-[#785116] border-[#EAD6A4]",
  blue: "bg-[#EAF2FE] text-[#154A9E] border-[#C6DAFC]",
  slate: "bg-[#ECEEF2] text-[#353D4B] border-[#D3D8E0]",
  emerald: "bg-[#EAF6EF] text-[#1F5E3B] border-[#C5E3D1]",
  stone: "bg-[#F2EFE8] text-[#4C473F] border-[#DFD9CC]",
};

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
              ? "bg-diaBlue text-white border-diaBlue"
              : "bg-[#EBF2FF] text-[#1746A2] border-[#C4D8FE]"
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
              ? "bg-white/20 text-white border-white/30"
              : "bg-[#E9F5F0] text-[#145345] border-[#BFE0D4]"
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
              : COSMETIC_TONE_CLASSES[tag.tone] ?? COSMETIC_TONE_CLASSES.stone
          )}
        >
          #{tag.label}
        </span>
      ))}
    </div>
  );
}
