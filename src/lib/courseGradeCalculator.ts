export type IndexGradeLetter = "A" | "AB" | "B" | "BC" | "C" | "D" | "E";
export type TargetIndexGrade = Exclude<IndexGradeLetter, "E">;

export interface AssessmentComponent {
  id: string;
  name: string;
  /** Persentase bobot komponen (0 - 100) */
  weight: number;
  /** Nilai angka 0 - 100, atau null jika nilai belum keluar */
  score: number | null;
}

export interface GradeThresholds {
  A: number;
  AB: number;
  B: number;
  BC: number;
  C: number;
  D: number;
}

export interface CourseGradeBreakdown {
  components: AssessmentComponent[];
  thresholds: GradeThresholds;
}

export interface CourseGradeCalculationResult {
  totalWeight: number;
  gradedWeight: number;
  remainingWeight: number;
  hasAnyScore: boolean;
  isWeightComplete: boolean;
  /** Akumulasi poin terbobot saat ini: sum((score * weight) / 100) */
  earnedPoints: number;
  /** Rata-rata nilai tertimbang pada komponen yang sudah memiliki nilai (0 - 100) */
  currentNormalizedScore: number | null;
  /** Nilai akhir skala 0 - 100 memakai total bobot komponen */
  finalScore: number | null;
  letterGrade: IndexGradeLetter | null;
}

export interface MinimumScoreSimulationResult {
  status: "already-achieved" | "achievable" | "impossible" | "no-weight";
  targetGrade: TargetIndexGrade;
  targetThreshold: number;
  targetWeight: number;
  currentOtherPoints: number;
  requiredScore: number | null;
}

export const TARGET_GRADE_ORDER: readonly TargetIndexGrade[] = [
  "A",
  "AB",
  "B",
  "BC",
  "C",
  "D",
] as const;

export const DEFAULT_GRADE_THRESHOLDS: GradeThresholds = {
  A: 80,
  AB: 73,
  B: 65,
  BC: 57,
  C: 50,
  D: 35,
};

/**
 * Rincian komponen standar: UAS, UTS, 2x KBF, dan Tugas (total 100%).
 */
export function createDefaultCourseGradeBreakdown(): CourseGradeBreakdown {
  return {
    components: [
      { id: "uas", name: "UAS", weight: 30, score: null },
      { id: "uts", name: "UTS", weight: 25, score: null },
      { id: "kbf-1", name: "KBF 1", weight: 15, score: null },
      { id: "kbf-2", name: "KBF 2", weight: 15, score: null },
      { id: "tugas", name: "Tugas", weight: 15, score: null },
    ],
    thresholds: { ...DEFAULT_GRADE_THRESHOLDS },
  };
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function clampWeight(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/**
 * Menentukan huruf indeks dari nilai angka (0-100) berdasarkan syarat batas kustom.
 */
export function resolveGradeFromScore(
  score: number,
  thresholds: GradeThresholds = DEFAULT_GRADE_THRESHOLDS,
): IndexGradeLetter {
  const s = clampScore(score);
  if (s >= thresholds.A) return "A";
  if (s >= thresholds.AB) return "AB";
  if (s >= thresholds.B) return "B";
  if (s >= thresholds.BC) return "BC";
  if (s >= thresholds.C) return "C";
  if (s >= thresholds.D) return "D";
  return "E";
}

/**
 * Menghitung nilai akhir dan indeks otomatis dari rincian komponen mata kuliah.
 * Jika total bobot = 100%, `finalScore` sama dengan `earnedPoints` (nilai belum keluar bernilai 0).
 * Jika semua nilai sudah terisi dan bobot belum 100%, nilai akhir dinormalisasi terhadap total bobot.
 */
export function calculateCourseGrade(
  breakdown: CourseGradeBreakdown,
): CourseGradeCalculationResult {
  let totalWeight = 0;
  let gradedWeight = 0;
  let earnedPoints = 0;
  let hasAnyScore = false;

  for (const comp of breakdown.components) {
    const w = clampWeight(comp.weight);
    totalWeight += w;
    if (comp.score !== null && Number.isFinite(comp.score)) {
      hasAnyScore = true;
      gradedWeight += w;
      earnedPoints += (clampScore(comp.score) * w) / 100;
    }
  }

  const remainingWeight = Math.max(0, totalWeight - gradedWeight);
  const isWeightComplete = Math.abs(totalWeight - 100) < 0.05;

  const currentNormalizedScore =
    hasAnyScore && gradedWeight > 0
      ? (earnedPoints / gradedWeight) * 100
      : null;

  let finalScore: number | null = null;
  if (hasAnyScore && totalWeight > 0) {
    finalScore = isWeightComplete
      ? earnedPoints
      : (earnedPoints / totalWeight) * 100;
  }

  const letterGrade =
    finalScore !== null
      ? resolveGradeFromScore(finalScore, breakdown.thresholds)
      : null;

  return {
    totalWeight,
    gradedWeight,
    remainingWeight,
    hasAnyScore,
    isWeightComplete,
    earnedPoints,
    currentNormalizedScore,
    finalScore,
    letterGrade,
  };
}

/**
 * Menghitung nilai minimal yang harus diperoleh pada komponen target (atau seluruh komponen
 * yang nilainya masih kosong) agar nilai akhir mata kuliah mencapai batas target indeks.
 */
export function calculateMinimumRequiredScore(
  breakdown: CourseGradeBreakdown,
  targetGrade: TargetIndexGrade,
  targetMode: "all-remaining" | string = "all-remaining",
): MinimumScoreSimulationResult {
  const targetThreshold = breakdown.thresholds[targetGrade];
  const totalWeight = breakdown.components.reduce(
    (sum, c) => sum + clampWeight(c.weight),
    0,
  );
  const effectiveScale = totalWeight > 0 ? totalWeight / 100 : 1;
  const requiredTotalPoints = targetThreshold * effectiveScale;

  let targetWeight = 0;
  let otherPoints = 0;

  for (const comp of breakdown.components) {
    const w = clampWeight(comp.weight);
    const isTarget =
      targetMode === "all-remaining"
        ? comp.score === null
        : comp.id === targetMode;

    if (isTarget) {
      targetWeight += w;
    } else if (comp.score !== null && Number.isFinite(comp.score)) {
      otherPoints += (clampScore(comp.score) * w) / 100;
    }
  }

  const neededFromTarget = requiredTotalPoints - otherPoints;

  if (neededFromTarget <= 1e-9) {
    return {
      status: "already-achieved",
      targetGrade,
      targetThreshold,
      targetWeight,
      currentOtherPoints: otherPoints,
      requiredScore: 0,
    };
  }

  if (targetWeight <= 0) {
    return {
      status: "no-weight",
      targetGrade,
      targetThreshold,
      targetWeight: 0,
      currentOtherPoints: otherPoints,
      requiredScore: null,
    };
  }

  const requiredScore = (neededFromTarget * 100) / targetWeight;

  if (requiredScore > 100 + 1e-9) {
    return {
      status: "impossible",
      targetGrade,
      targetThreshold,
      targetWeight,
      currentOtherPoints: otherPoints,
      requiredScore,
    };
  }

  return {
    status: "achievable",
    targetGrade,
    targetThreshold,
    targetWeight,
    currentOtherPoints: otherPoints,
    requiredScore: Math.max(0, Math.min(100, requiredScore)),
  };
}

/**
 * Membersihkan rincian komponen & batas nilai dari JSON localStorage secara defensif.
 */
export function sanitizeCourseGradeBreakdown(
  raw: unknown,
): CourseGradeBreakdown | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }

  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.components) || record.components.length === 0) {
    return undefined;
  }

  const components: AssessmentComponent[] = [];
  const seenIds = new Set<string>();

  for (let idx = 0; idx < record.components.length; idx += 1) {
    const item = record.components[idx];
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const obj = item as Record<string, unknown>;

    const id =
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim().slice(0, 40)
        : `comp-${idx + 1}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const name =
      typeof obj.name === "string" ? obj.name.trim().slice(0, 48) : `Komponen ${idx + 1}`;
    const weight =
      typeof obj.weight === "number" && Number.isFinite(obj.weight)
        ? clampWeight(obj.weight)
        : 0;
    const score =
      obj.score === null || obj.score === undefined
        ? null
        : typeof obj.score === "number" && Number.isFinite(obj.score)
          ? clampScore(obj.score)
          : null;

    components.push({
      id,
      name: name || `Komponen ${idx + 1}`,
      weight,
      score,
    });
  }

  if (components.length === 0) {
    return undefined;
  }

  const rawTh =
    record.thresholds &&
    typeof record.thresholds === "object" &&
    !Array.isArray(record.thresholds)
      ? (record.thresholds as Record<string, unknown>)
      : {};

  const pickThreshold = (key: keyof GradeThresholds): number => {
    const val = rawTh[key];
    return typeof val === "number" && Number.isFinite(val)
      ? clampScore(val)
      : DEFAULT_GRADE_THRESHOLDS[key];
  };

  return {
    components,
    thresholds: {
      A: pickThreshold("A"),
      AB: pickThreshold("AB"),
      B: pickThreshold("B"),
      BC: pickThreshold("BC"),
      C: pickThreshold("C"),
      D: pickThreshold("D"),
    },
  };
}
