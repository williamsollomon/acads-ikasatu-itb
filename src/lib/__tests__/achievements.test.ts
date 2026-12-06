import { describe, expect, it } from "vitest";
import type { AchievementItem } from "@/data/achievements";
import { filterAndGroupAchievements } from "@/lib/achievements";

const sampleItems: AchievementItem[] = [
  {
    id: "p1",
    year: 2024,
    title: "Juara 2 Olimpiade Fisika",
    recipients: ["Budi Santoso"],
    description: "Tingkat nasional di Bandung.",
    imageUrl: null,
    detailUrl: null,
  },
  {
    id: "p2",
    year: 2026,
    title: "Medali Emas Pemrograman",
    recipients: ["Andi Wijaya", "Citra Lestari"],
    description: "Kompetisi pemrograman antar perguruan tinggi.",
    imageUrl: null,
    detailUrl: null,
  },
  {
    id: "p3",
    year: 2026,
    title: "Juara 1 Karya Tulis Ilmiah",
    recipients: ["Dina Pratama"],
    description: "Inovasi energi terbarukan.",
    imageUrl: null,
    detailUrl: null,
  },
];

describe("filterAndGroupAchievements", () => {
  it("mengelompokkan prestasi per tahun dengan urutan terbaru di atas", () => {
    const groups = filterAndGroupAchievements(sampleItems, "");
    expect(groups.map((g) => g.year)).toEqual([2026, 2024]);
    expect(groups[0].items).toHaveLength(2);
    expect(groups[1].items).toHaveLength(1);
  });

  it("menyaring berdasarkan judul, nama anggota, maupun tahun secara case-insensitive", () => {
    expect(filterAndGroupAchievements(sampleItems, "citra")).toEqual([
      { year: 2026, items: [sampleItems[1]] },
    ]);

    expect(filterAndGroupAchievements(sampleItems, "FISIKA")).toEqual([
      { year: 2024, items: [sampleItems[0]] },
    ]);

    expect(filterAndGroupAchievements(sampleItems, "2026")).toEqual([
      { year: 2026, items: [sampleItems[1], sampleItems[2]] },
    ]);
  });

  it("mengembalikan array kosong jika tidak ada hasil cocok", () => {
    expect(filterAndGroupAchievements(sampleItems, "tidak-ada")).toEqual([]);
  });
});
