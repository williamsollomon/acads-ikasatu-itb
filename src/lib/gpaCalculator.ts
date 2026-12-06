import { coursesByCode, facultyCurricula } from "@/data/courses";
import { FACULTY_CODES, type FacultyCode } from "@/data/faculties";
import {
  sanitizeCourseGradeBreakdown,
  type CourseGradeBreakdown,
} from "@/lib/courseGradeCalculator";

export const GRADE_WEIGHTS = {
  A: 4,
  AB: 3.5,
  B: 3,
  BC: 2.5,
  C: 2,
  D: 1,
  E: 0,
} as const;

export type GradeLetter = keyof typeof GRADE_WEIGHTS;

export const GRADE_OPTIONS: readonly GradeLetter[] = [
  "A",
  "AB",
  "B",
  "BC",
  "C",
  "D",
  "E",
] as const;

export const MIN_SKS = 1;
export const MAX_SKS = 6;
export const SKS_OPTIONS = [1, 2, 3, 4, 5, 6] as const;

export type SteikTrack = "IF" | "STI";

export const STEIK_TRACKS: readonly SteikTrack[] = ["IF", "STI"] as const;

export const CALCULATOR_STORAGE_KEY = "acads-ikasatu-gpa-calculator-v1";
export const CALCULATOR_STORAGE_VERSION = 1;

export interface CalculatorCourse {
  id: string;
  code?: string;
  name: string;
  sks: number;
  grade: GradeLetter;
  gradeBreakdown?: CourseGradeBreakdown;
}

export interface CalculatorSemester {
  id: string;
  name: string;
  /**
   * Jika terisi ("IF" atau "STI"), semester ini merupakan jalur alternatif
   * yang hanya masuk hitungan IPK bila sesuai dengan selectedTrack.
   */
  track?: SteikTrack;
  /**
   * Semester bawaan STEI-K (TPB, Sem 2 IF, Sem 2 STI) dilindungi agar struktur jalur alternatif tetap utuh.
   */
  isLocked?: boolean;
  courses: CalculatorCourse[];
}

export interface FacultyCalculatorState {
  faculty: FacultyCode;
  selectedTrack: SteikTrack;
  activeSemesterId: string;
  semesters: CalculatorSemester[];
}

export interface CalculatorStoragePayload {
  version: typeof CALCULATOR_STORAGE_VERSION;
  activeFaculty: FacultyCode;
  byFaculty: Partial<Record<FacultyCode, FacultyCalculatorState>>;
  savedAt: string;
}

export interface SemesterCalculationResult {
  totalSks: number;
  totalQualityPoints: number;
  ip: number | null;
  formattedIp: string;
}

export interface CumulativeCalculationResult {
  totalSks: number;
  totalQualityPoints: number;
  ipk: number | null;
  formattedIpk: string;
  includedSemesterIds: string[];
}

export function isValidFacultyCode(value: unknown): value is FacultyCode {
  return (
    typeof value === "string" &&
    (FACULTY_CODES as readonly string[]).includes(value)
  );
}

export function isValidGrade(value: unknown): value is GradeLetter {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(GRADE_WEIGHTS, value)
  );
}

export function isValidTrack(value: unknown): value is SteikTrack {
  return value === "IF" || value === "STI";
}

/**
 * Memastikan SKS adalah bilangan bulat antara 1 sampai 6.
 */
export function isValidSks(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_SKS &&
    value <= MAX_SKS
  );
}

/**
 * Mengonversi nilai angka sembarang ke bilangan bulat SKS 1..6.
 */
export function clampSks(value: unknown, fallback = 2): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  const rounded = Math.round(value);
  if (rounded < MIN_SKS) return MIN_SKS;
  if (rounded > MAX_SKS) return MAX_SKS;
  return rounded;
}

export function getGradeWeight(grade: GradeLetter): number {
  return GRADE_WEIGHTS[grade];
}

/**
 * Format IP/IPK menjadi 2 angka di belakang koma, atau "-" jika null / SKS nol.
 */
export function formatGpa(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "-";
  }
  const normalized = Math.abs(value) < 1e-12 ? 0 : value;
  return normalized.toFixed(2);
}

/**
 * Menghitung IP satu semester: jumlah (SKS * bobot) / jumlah SKS.
 * Baris dengan SKS di luar 1..6 atau nilai tidak valid diabaikan demi keamanan perhitungan.
 */
export function calculateSemesterSummary(
  courses: readonly CalculatorCourse[]
): SemesterCalculationResult {
  let totalSks = 0;
  let totalQualityPoints = 0;

  for (const course of courses) {
    if (!isValidSks(course.sks) || !isValidGrade(course.grade)) {
      continue;
    }
    totalSks += course.sks;
    totalQualityPoints += course.sks * GRADE_WEIGHTS[course.grade];
  }

  if (totalSks === 0) {
    return {
      totalSks: 0,
      totalQualityPoints: 0,
      ip: null,
      formattedIp: "-",
    };
  }

  const ip = totalQualityPoints / totalSks;
  return {
    totalSks,
    totalQualityPoints,
    ip,
    formattedIp: formatGpa(ip),
  };
}

/**
 * Menentukan apakah sebuah semester ikut dihitung dalam IPK.
 * Semester tanpa label `track` (TPB dan semester tambahan) selalu dihitung.
 * Semester dengan label `track` hanya dihitung jika cocok dengan jalur terpilih.
 */
export function isSemesterIncludedInIpk(
  semester: Pick<CalculatorSemester, "track">,
  selectedTrack: SteikTrack
): boolean {
  if (!semester.track) {
    return true;
  }
  return semester.track === selectedTrack;
}

/**
 * Menghitung IPK kumulatif:
 * jumlah (SKS * bobot) semua semester yang dihitung / jumlah SKS-nya (bukan rata-rata IP).
 */
export function calculateCumulativeSummary(
  semesters: readonly CalculatorSemester[],
  selectedTrack: SteikTrack = "IF"
): CumulativeCalculationResult {
  let totalSks = 0;
  let totalQualityPoints = 0;
  const includedSemesterIds: string[] = [];

  for (const semester of semesters) {
    if (!isSemesterIncludedInIpk(semester, selectedTrack)) {
      continue;
    }
    includedSemesterIds.push(semester.id);
    const summary = calculateSemesterSummary(semester.courses);
    totalSks += summary.totalSks;
    totalQualityPoints += summary.totalQualityPoints;
  }

  if (totalSks === 0) {
    return {
      totalSks: 0,
      totalQualityPoints: 0,
      ipk: null,
      formattedIpk: "-",
      includedSemesterIds,
    };
  }

  const ipk = totalQualityPoints / totalSks;
  return {
    totalSks,
    totalQualityPoints,
    ipk,
    formattedIpk: formatGpa(ipk),
    includedSemesterIds,
  };
}

export function hasAlternativeTracks(
  semesters: readonly CalculatorSemester[]
): boolean {
  const tracks = new Set<SteikTrack>();
  for (const sem of semesters) {
    if (sem.track) {
      tracks.add(sem.track);
    }
  }
  return tracks.size > 1;
}

/**
 * Membangun data awal kalkulator berdasarkan fakultas:
 * - STEI-K: terisi Semester 1 (TPB), Semester 2 IF, dan Semester 2 STI dari src/data/courses.ts dengan nilai awal A.
 * - Fakultas lain: mulai dari satu semester kosong yang siap diisi sendiri.
 */
export function createInitialFacultyState(
  faculty: FacultyCode
): FacultyCalculatorState {
  if (faculty === "STEI-K") {
    const curriculum = facultyCurricula["STEI-K"];
    if (curriculum) {
      const semesters: CalculatorSemester[] = curriculum.semesters.map((sem) => {
        const track: SteikTrack | undefined =
          sem.id === "sem-2-if"
            ? "IF"
            : sem.id === "sem-2-sti"
              ? "STI"
              : undefined;

        const courses: CalculatorCourse[] = sem.courseCodes
          .map((code) => coursesByCode[code])
          .filter((item): item is NonNullable<typeof item> => Boolean(item))
          .map((item) => ({
            id: `${sem.id}-${item.code}`,
            code: item.code,
            name: item.name,
            sks: clampSks(item.sks),
            grade: "A" as const,
          }));

        return {
          id: sem.id,
          name: sem.label,
          track,
          isLocked: true,
          courses,
        };
      });

      return {
        faculty: "STEI-K",
        selectedTrack: "IF",
        activeSemesterId: semesters[0]?.id ?? "sem-1-tpb",
        semesters,
      };
    }
  }

  return {
    faculty,
    selectedTrack: "IF",
    activeSemesterId: "sem-1",
    semesters: [
      {
        id: "sem-1",
        name: "Semester 1",
        isLocked: false,
        courses: [],
      },
    ],
  };
}

function generateNextSemesterNumber(semesters: readonly CalculatorSemester[]): number {
  const hasTracks = hasAlternativeTracks(semesters);
  let maxNumber = hasTracks ? 2 : 0;

  for (const sem of semesters) {
    const match = /^Semester\s+(\d+)/i.exec(sem.name.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }

  const baseCount = hasTracks ? Math.max(2, semesters.length - 1) : semesters.length;
  return Math.max(maxNumber, baseCount) + 1;
}

export function addCourseToSemester(
  state: FacultyCalculatorState,
  semesterId: string,
  input?: Partial<Pick<CalculatorCourse, "id" | "code" | "name" | "sks" | "grade">>
): FacultyCalculatorState {
  const targetExists = state.semesters.some((s) => s.id === semesterId);
  if (!targetExists) return state;

  const newCourse: CalculatorCourse = {
    id: input?.id ?? `course-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    code: input?.code,
    name: input?.name ?? "",
    sks: isValidSks(input?.sks) ? input.sks : clampSks(input?.sks ?? 2),
    grade: isValidGrade(input?.grade) ? input.grade : "A",
  };

  return {
    ...state,
    semesters: state.semesters.map((sem) =>
      sem.id === semesterId
        ? { ...sem, courses: [...sem.courses, newCourse] }
        : sem
    ),
  };
}

export function updateCourseInSemester(
  state: FacultyCalculatorState,
  semesterId: string,
  courseId: string,
  patch: Partial<Pick<CalculatorCourse, "name" | "sks" | "grade" | "gradeBreakdown">>
): FacultyCalculatorState {
  return {
    ...state,
    semesters: state.semesters.map((sem) => {
      if (sem.id !== semesterId) return sem;
      return {
        ...sem,
        courses: sem.courses.map((course) => {
          if (course.id !== courseId) return course;
          return {
            ...course,
            name: typeof patch.name === "string" ? patch.name : course.name,
            sks:
              patch.sks !== undefined
                ? isValidSks(patch.sks)
                  ? patch.sks
                  : clampSks(patch.sks, course.sks)
                : course.sks,
            grade:
              patch.grade !== undefined && isValidGrade(patch.grade)
                ? patch.grade
                : course.grade,
            ...(patch.gradeBreakdown !== undefined
              ? { gradeBreakdown: patch.gradeBreakdown }
              : {}),
          };
        }),
      };
    }),
  };
}

export function removeCourseFromSemester(
  state: FacultyCalculatorState,
  semesterId: string,
  courseId: string
): FacultyCalculatorState {
  return {
    ...state,
    semesters: state.semesters.map((sem) =>
      sem.id === semesterId
        ? {
            ...sem,
            courses: sem.courses.filter((c) => c.id !== courseId),
          }
        : sem
    ),
  };
}

export function addSemester(
  state: FacultyCalculatorState,
  options?: { id?: string; name?: string }
): FacultyCalculatorState {
  const nextNumber = generateNextSemesterNumber(state.semesters);
  const id =
    options?.id ??
    `sem-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const name = options?.name?.trim() || `Semester ${nextNumber}`;

  const newSemester: CalculatorSemester = {
    id,
    name,
    isLocked: false,
    courses: [],
  };

  return {
    ...state,
    activeSemesterId: id,
    semesters: [...state.semesters, newSemester],
  };
}

export function canRemoveSemester(
  state: FacultyCalculatorState,
  semesterId: string
): boolean {
  if (state.semesters.length <= 1) return false;
  const target = state.semesters.find((s) => s.id === semesterId);
  if (!target) return false;
  return !target.isLocked;
}

export function removeSemester(
  state: FacultyCalculatorState,
  semesterId: string
): FacultyCalculatorState {
  if (!canRemoveSemester(state, semesterId)) {
    return state;
  }

  const removedIndex = state.semesters.findIndex((s) => s.id === semesterId);
  const remaining = state.semesters.filter((s) => s.id !== semesterId);

  let nextActiveId = state.activeSemesterId;
  if (state.activeSemesterId === semesterId) {
    const fallbackIndex = Math.max(0, removedIndex - 1);
    nextActiveId = remaining[fallbackIndex]?.id ?? remaining[0].id;
  }

  return {
    ...state,
    activeSemesterId: nextActiveId,
    semesters: remaining,
  };
}

export function setSelectedTrack(
  state: FacultyCalculatorState,
  track: SteikTrack
): FacultyCalculatorState {
  if (!isValidTrack(track)) return state;

  const activeSemester = state.semesters.find(
    (s) => s.id === state.activeSemesterId
  );

  // Jika pengguna sedang membuka semester jalur alternatif, langsung alihkan tampilan ke semester jalur baru
  let nextActiveId = state.activeSemesterId;
  if (activeSemester?.track && activeSemester.track !== track) {
    const matchingTrackSemester = state.semesters.find((s) => s.track === track);
    if (matchingTrackSemester) {
      nextActiveId = matchingTrackSemester.id;
    }
  }

  return {
    ...state,
    selectedTrack: track,
    activeSemesterId: nextActiveId,
  };
}

function sanitizeCourse(raw: unknown): CalculatorCourse | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const id =
    typeof record.id === "string" && record.id.trim().length > 0
      ? record.id
      : null;
  const name = typeof record.name === "string" ? record.name : null;

  if (!id || name === null) {
    return null;
  }

  if (typeof record.sks !== "number" || !Number.isFinite(record.sks)) {
    return null;
  }

  if (!isValidGrade(record.grade)) {
    return null;
  }

  const gradeBreakdown = sanitizeCourseGradeBreakdown(record.gradeBreakdown);

  return {
    id,
    code:
      typeof record.code === "string" && record.code.trim().length > 0
        ? record.code
        : undefined,
    name,
    sks: clampSks(record.sks),
    grade: record.grade,
    ...(gradeBreakdown ? { gradeBreakdown } : {}),
  };
}

function sanitizeSemester(
  raw: unknown,
  faculty: FacultyCode
): CalculatorSemester | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const id =
    typeof record.id === "string" && record.id.trim().length > 0
      ? record.id
      : null;
  const name =
    typeof record.name === "string" && record.name.trim().length > 0
      ? record.name
      : null;

  if (!id || !name || !Array.isArray(record.courses)) {
    return null;
  }

  const courses: CalculatorCourse[] = [];
  const seenCourseIds = new Set<string>();
  for (const rawCourse of record.courses) {
    const sanitized = sanitizeCourse(rawCourse);
    if (sanitized && !seenCourseIds.has(sanitized.id)) {
      seenCourseIds.add(sanitized.id);
      courses.push(sanitized);
    }
  }

  // Jaga metadata bawaan STEI-K agar struktur jalur alternatif tetap konsisten
  const isSteikLocked =
    faculty === "STEI-K" &&
    (id === "sem-1-tpb" || id === "sem-2-if" || id === "sem-2-sti");

  const track: SteikTrack | undefined =
    faculty === "STEI-K" && id === "sem-2-if"
      ? "IF"
      : faculty === "STEI-K" && id === "sem-2-sti"
        ? "STI"
        : isValidTrack(record.track)
          ? record.track
          : undefined;

  return {
    id,
    name,
    track,
    isLocked: isSteikLocked ? true : Boolean(record.isLocked),
    courses,
  };
}

function sanitizeFacultyState(
  raw: unknown,
  faculty: FacultyCode
): FacultyCalculatorState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.semesters) || record.semesters.length === 0) {
    return null;
  }

  const semesters: CalculatorSemester[] = [];
  const seenSemesterIds = new Set<string>();

  for (const rawSemester of record.semesters) {
    const sanitized = sanitizeSemester(rawSemester, faculty);
    if (sanitized && !seenSemesterIds.has(sanitized.id)) {
      seenSemesterIds.add(sanitized.id);
      semesters.push(sanitized);
    }
  }

  if (semesters.length === 0) {
    return null;
  }

  const selectedTrack: SteikTrack = isValidTrack(record.selectedTrack)
    ? record.selectedTrack
    : "IF";

  const activeSemesterId =
    typeof record.activeSemesterId === "string" &&
    semesters.some((s) => s.id === record.activeSemesterId)
      ? record.activeSemesterId
      : semesters[0].id;

  return {
    faculty,
    selectedTrack,
    activeSemesterId,
    semesters,
  };
}

export function serializeCalculatorStorage(
  payload: CalculatorStoragePayload
): string {
  return JSON.stringify(payload);
}

/**
 * Mengurai data localStorage secara defensif.
 * Data rusak, format salah, atau JSON invalid akan menghasilkan null tanpa melempar error.
 */
export function parseCalculatorStorage(
  raw: string | null
): CalculatorStoragePayload | null {
  if (!raw || typeof raw !== "string") {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  const rawByFaculty = record.byFaculty;

  if (!rawByFaculty || typeof rawByFaculty !== "object" || Array.isArray(rawByFaculty)) {
    return null;
  }

  const byFaculty: Partial<Record<FacultyCode, FacultyCalculatorState>> = {};
  let validEntryCount = 0;

  for (const [key, value] of Object.entries(rawByFaculty as Record<string, unknown>)) {
    if (!isValidFacultyCode(key)) {
      continue;
    }
    const sanitizedState = sanitizeFacultyState(value, key);
    if (sanitizedState) {
      byFaculty[key] = sanitizedState;
      validEntryCount += 1;
    }
  }

  if (validEntryCount === 0) {
    return null;
  }

  const activeFaculty: FacultyCode = isValidFacultyCode(record.activeFaculty)
    ? record.activeFaculty
    : (Object.keys(byFaculty)[0] as FacultyCode);

  const savedAt =
    typeof record.savedAt === "string" && record.savedAt.length > 0
      ? record.savedAt
      : "";

  return {
    version: CALCULATOR_STORAGE_VERSION,
    activeFaculty,
    byFaculty,
    savedAt,
  };
}
