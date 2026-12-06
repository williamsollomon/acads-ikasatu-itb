import { describe, expect, it } from "vitest";
import {
  calculateCourseGrade,
  calculateMinimumRequiredScore,
  createDefaultCourseGradeBreakdown,
  DEFAULT_GRADE_THRESHOLDS,
  resolveGradeFromScore,
  sanitizeCourseGradeBreakdown,
  type CourseGradeBreakdown,
} from "@/lib/courseGradeCalculator";

describe("kalkulator nilai indeks per mata kuliah", () => {
  it("menyediakan 5 komponen standar (UAS, UTS, 2x KBF, Tugas) dengan total bobot 100%", () => {
    const def = createDefaultCourseGradeBreakdown();
    expect(def.components.map((c) => c.name)).toEqual([
      "UAS",
      "UTS",
      "KBF 1",
      "KBF 2",
      "Tugas",
    ]);
    const totalWeight = def.components.reduce((sum, c) => sum + c.weight, 0);
    expect(totalWeight).toBe(100);
    expect(def.thresholds).toEqual(DEFAULT_GRADE_THRESHOLDS);
  });

  it("menghitung nilai akhir dan indeks otomatis saat komponen diisi serta mendukung kustomisasi persentase & batas indeks", () => {
    const breakdown: CourseGradeBreakdown = {
      components: [
        { id: "uas", name: "UAS", weight: 35, score: 82 },
        { id: "uts", name: "UTS", weight: 25, score: 78 },
        { id: "kbf-1", name: "KBF 1", weight: 10, score: 80 },
        { id: "kbf-2", name: "KBF 2", weight: 10, score: 90 },
        { id: "tugas", name: "Tugas", weight: 10, score: 95 },
        { id: "praktikum", name: "Praktikum", weight: 10, score: 85 },
      ],
      thresholds: {
        A: 82,
        AB: 75,
        B: 68,
        BC: 60,
        C: 52,
        D: 40,
      },
    };

    const result = calculateCourseGrade(breakdown);
    // 35*0.82 + 25*0.78 + 10*0.80 + 10*0.90 + 10*0.95 + 10*0.85
    // = 28.7 + 19.5 + 8 + 9 + 9.5 + 8.5 = 83.2
    expect(result.totalWeight).toBe(100);
    expect(result.isWeightComplete).toBe(true);
    expect(result.finalScore).toBeCloseTo(83.2, 2);
    expect(result.letterGrade).toBe("A");

    // Jika syarat batas A dinaikkan ke 85, maka 83.2 menjadi AB
    const stricter = resolveGradeFromScore(result.finalScore!, {
      ...breakdown.thresholds,
      A: 85,
    });
    expect(stricter).toBe("AB");
  });

  it("menghitung nilai minimal pada komponen tersisa untuk mencapai target indeks", () => {
    // UTS(25%)=80 -> 20, KBF1(15%)=70 -> 10.5, KBF2(15%)=80 -> 12, Tugas(15%)=90 -> 13.5
    // Total poin sementara = 56. UAS(30%) belum diisi. Target A (>= 80) butuh (80 - 56)*100/30 = 80.00
    const breakdown: CourseGradeBreakdown = {
      components: [
        { id: "uas", name: "UAS", weight: 30, score: null },
        { id: "uts", name: "UTS", weight: 25, score: 80 },
        { id: "kbf-1", name: "KBF 1", weight: 15, score: 70 },
        { id: "kbf-2", name: "KBF 2", weight: 15, score: 80 },
        { id: "tugas", name: "Tugas", weight: 15, score: 90 },
      ],
      thresholds: { ...DEFAULT_GRADE_THRESHOLDS },
    };

    const minForA = calculateMinimumRequiredScore(breakdown, "A", "uas");
    expect(minForA.status).toBe("achievable");
    expect(minForA.requiredScore).toBeCloseTo(80, 2);

    // Target D (>= 35) sudah tercapai (56 >= 35)
    const minForD = calculateMinimumRequiredScore(breakdown, "D", "uas");
    expect(minForD.status).toBe("already-achieved");
    expect(minForD.requiredScore).toBe(0);

    // Target mustahil (> 100) jika batas A = 90 -> butuh (90 - 56)*100/30 = 113.33
    const impossible = calculateMinimumRequiredScore(
      { ...breakdown, thresholds: { ...DEFAULT_GRADE_THRESHOLDS, A: 90 } },
      "A",
      "uas",
    );
    expect(impossible.status).toBe("impossible");
    expect(impossible.requiredScore).toBeGreaterThan(100);
  });

  it("membersihkan rincian rusak saat parsing localStorage secara aman", () => {
    expect(sanitizeCourseGradeBreakdown(null)).toBeUndefined();
    expect(sanitizeCourseGradeBreakdown({ components: [] })).toBeUndefined();

    const cleaned = sanitizeCourseGradeBreakdown({
      components: [
        { id: "uas", name: "UAS", weight: 150, score: 120 },
        { id: "uts", name: "UTS", weight: -10, score: null },
      ],
      thresholds: { A: 85 },
    });
    expect(cleaned?.components[0].weight).toBe(100);
    expect(cleaned?.components[0].score).toBe(100);
    expect(cleaned?.components[1].weight).toBe(0);
    expect(cleaned?.thresholds.A).toBe(85);
    expect(cleaned?.thresholds.AB).toBe(DEFAULT_GRADE_THRESHOLDS.AB);
  });
});
