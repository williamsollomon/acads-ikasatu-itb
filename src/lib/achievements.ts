import type { AchievementItem } from "@/data/achievements";

export interface AchievementYearGroup {
  year: number;
  items: AchievementItem[];
}

/**
 * Menyaring daftar prestasi berdasarkan kata kunci (judul, nama penerima, deskripsi, atau tahun)
 * lalu mengelompokkannya per tahun secara menurun (terbaru di atas).
 */
export function filterAndGroupAchievements(
  items: readonly AchievementItem[],
  query: string
): AchievementYearGroup[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = normalizedQuery
    ? items.filter((item) => {
        if (String(item.year).includes(normalizedQuery)) return true;
        if (item.title.toLowerCase().includes(normalizedQuery)) return true;
        if (item.description.toLowerCase().includes(normalizedQuery)) return true;
        return item.recipients.some((name) =>
          name.toLowerCase().includes(normalizedQuery)
        );
      })
    : items;

  const groupedMap = new Map<number, AchievementItem[]>();
  for (const item of filtered) {
    const bucket = groupedMap.get(item.year);
    if (bucket) {
      bucket.push(item);
    } else {
      groupedMap.set(item.year, [item]);
    }
  }

  return Array.from(groupedMap.entries())
    .sort(([yearA], [yearB]) => yearB - yearA)
    .map(([year, groupItems]) => ({
      year,
      items: groupItems,
    }));
}
