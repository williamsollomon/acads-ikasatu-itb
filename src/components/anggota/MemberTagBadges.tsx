"use client";

import {
  normalizeCosmeticTagsFromCatalog,
  type AccessTag,
  type CosmeticTagItem,
  type CosmeticTagTone,
} from "@/lib/auth";
import { cn } from "@/lib/utils";

const COSMETIC_TONE_CLASSES: Record<CosmeticTagTone, string> = {
  rose: "bg-[#F6F0F1] text-[#6E4A52] border-[#E6D9DC]",
  amber: "bg-[#F7F3EA] text-[#6E5A38] border-[#E6DEC9]",
  blue: "bg-[#EFF2F7] text-[#3B4E6B] border-[#D8E0EC]",
  slate: "bg-[#F1F2F4] text-[#454A54] border-[#DCDEE3]",
  emerald: "bg-[#EFF4F1] text-[#3B5447] border-[#D7E2DC]",
  stone: "bg-[#F4F2EE] text-[#544F47] border-[#E2DDD4]",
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
              : COSMETIC_TONE_CLASSES[tag.tone] ?? COSMETIC_TONE_CLASSES.stone
          )}
        >
          #{tag.label}
        </span>
      ))}
    </div>
  );
}
