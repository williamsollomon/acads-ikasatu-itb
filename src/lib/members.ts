import type { MemberItem, MemberRoleType } from "@/data/members";

export interface MemberYearGroup {
  year: number;
  pjItems: MemberItem[];
  regularItems: MemberItem[];
  /** Gabungan terurut: PJ terlebih dahulu, diikuti Anggota biasa */
  items: MemberItem[];
}

export function getMemberYears(items: readonly MemberItem[]): number[] {
  const years = new Set<number>();
  for (const item of items) {
    years.add(item.year);
  }
  return Array.from(years).sort((a, b) => b - a);
}

/**
 * Menyaring daftar anggota berdasarkan kata kunci (nama, fakultas, jurusan, peran, kutipan, tahun,
 * atau status PJ/Anggota) serta filter tahun/peran opsional, lalu mengelompokkannya per angkatan.
 */
export function filterAndGroupMembers(
  items: readonly MemberItem[],
  query: string,
  yearFilter: number | "all" = "all",
  roleFilter: MemberRoleType | "all" = "all"
): MemberYearGroup[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (yearFilter !== "all" && item.year !== yearFilter) {
      return false;
    }
    if (roleFilter !== "all" && item.roleType !== roleFilter) {
      return false;
    }
    if (!normalizedQuery) return true;

    const roleKeyword =
      item.roleType === "pj" ? "pj penanggung jawab" : "anggota biasa";

    if (String(item.year).includes(normalizedQuery)) return true;
    if (item.academicStatus.toLowerCase().includes(normalizedQuery)) return true;
    if (roleKeyword.includes(normalizedQuery)) return true;
    if (item.name.toLowerCase().includes(normalizedQuery)) return true;
    if (item.faculty.toLowerCase().includes(normalizedQuery)) return true;
    if (item.major.toLowerCase().includes(normalizedQuery)) return true;
    if (item.quote.toLowerCase().includes(normalizedQuery)) return true;
    if (
      item.cosmeticTags?.some(
        (slug) =>
          slug.toLowerCase().includes(normalizedQuery) ||
          slug.replace(/-/g, " ").toLowerCase().includes(normalizedQuery),
      )
    ) {
      return true;
    }
    if (
      item.accessTags?.some(
        (tag) =>
          tag.faculty.toLowerCase().includes(normalizedQuery) ||
          (tag.major?.toLowerCase().includes(normalizedQuery) ?? false),
      )
    ) {
      return true;
    }
    return item.bio.toLowerCase().includes(normalizedQuery);
  });

  const groupedMap = new Map<
    number,
    { pjItems: MemberItem[]; regularItems: MemberItem[] }
  >();

  for (const item of filtered) {
    let bucket = groupedMap.get(item.year);
    if (!bucket) {
      bucket = { pjItems: [], regularItems: [] };
      groupedMap.set(item.year, bucket);
    }
    if (item.roleType === "pj") {
      bucket.pjItems.push(item);
    } else {
      bucket.regularItems.push(item);
    }
  }

  return Array.from(groupedMap.entries())
    .sort(([yearA], [yearB]) => yearB - yearA)
    .map(([year, bucket]) => ({
      year,
      pjItems: bucket.pjItems,
      regularItems: bucket.regularItems,
      items: [...bucket.pjItems, ...bucket.regularItems],
    }));
}

export function getAdjacentMembers(
  flatItems: readonly MemberItem[],
  activeId: string
): {
  active: MemberItem | null;
  prev: MemberItem | null;
  next: MemberItem | null;
} {
  if (flatItems.length === 0) {
    return { active: null, prev: null, next: null };
  }

  const idx = flatItems.findIndex((item) => item.id === activeId);
  const resolvedIdx = idx >= 0 ? idx : 0;
  const active = flatItems[resolvedIdx];

  if (flatItems.length === 1) {
    return { active, prev: null, next: null };
  }

  const prevIdx = (resolvedIdx - 1 + flatItems.length) % flatItems.length;
  const nextIdx = (resolvedIdx + 1) % flatItems.length;

  return {
    active,
    prev: flatItems[prevIdx],
    next: flatItems[nextIdx],
  };
}
