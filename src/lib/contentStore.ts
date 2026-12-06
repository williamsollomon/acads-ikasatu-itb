import { achievements as SEED_ACHIEVEMENTS, type AchievementItem } from "@/data/achievements";
import {
  courseDriveLinks,
  coursesByCode,
  facultyCurricula,
  type CourseItem,
} from "@/data/courses";
import { DUMP_SAMPLE_PHOTOS } from "@/data/dumpSample";
import {
  FACULTY_CODES,
  type FacultyCode,
  type FacultyInfo,
  type StudyProgram,
} from "@/data/faculties";
import type { DumpPhotoItem } from "@/lib/dump";

export interface AchievementProposedPatch {
  year?: number;
  title?: string;
  recipients?: string[];
  description?: string;
  detailUrl?: string | null;
}

export interface AchievementChangeRequest {
  id: string;
  achievementId: string;
  achievementTitle: string;
  requestedByUserId: string;
  requestedByName: string;
  actionType: "edit" | "delete";
  reason: string;
  proposedPatch?: AchievementProposedPatch;
  status: "menunggu" | "disetujui" | "ditolak";
  createdAt: string;
}

export interface CustomCourseRecord {
  id: string;
  faculty: FacultyCode;
  semesterLabel: string;
  code: string;
  name: string;
  sks: number;
  description: string;
  driveUrl: string | null;
  updatedBy?: string;
}

export interface FacultyOverrideRecord {
  faculty: FacultyCode;
  fullName: string;
  description: string | null;
  officialUrl: string | null;
  programs: StudyProgram[];
}

export interface MergedFacultyCatalog {
  semesters: {
    id: string;
    label: string;
    courseCodes: string[];
  }[];
  coursesMap: Record<string, CourseItem>;
  driveLinksMap: Record<string, string | null>;
  customIdsByCode: Record<string, string>;
}

const VALID_FACULTY_SET = new Set<string>(FACULTY_CODES);

function isSafeHttpUrl(url: string): boolean {
  return url.startsWith("https://") || url.startsWith("http://");
}

function isSafeImageUrl(url: string): boolean {
  return (
    isSafeHttpUrl(url) ||
    url.startsWith("/") ||
    url.startsWith("data:image/")
  );
}

export function validateAchievementInput(raw: Record<string, unknown>): {
  valid: boolean;
  error?: string;
  data?: Omit<AchievementItem, "id">;
} {
  const year = Number(raw.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2035) {
    return { valid: false, error: "Tahun prestasi harus antara 2000 hingga 2035." };
  }

  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (title.length < 3 || title.length > 140) {
    return { valid: false, error: "Judul prestasi harus antara 3 sampai 140 karakter." };
  }

  let recipients: string[] = [];
  if (Array.isArray(raw.recipients)) {
    recipients = raw.recipients
      .map((entry) => (typeof entry === "string" ? entry.trim() : ""))
      .filter(Boolean);
  } else if (typeof raw.recipients === "string") {
    recipients = raw.recipients
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }

  if (recipients.length === 0) {
    return { valid: false, error: "Isi minimal satu nama anggota penerima prestasi." };
  }

  const description = typeof raw.description === "string" ? raw.description.trim() : "";
  if (description.length < 5 || description.length > 600) {
    return { valid: false, error: "Ringkasan prestasi harus antara 5 sampai 600 karakter." };
  }

  let detailUrl: string | null = null;
  if (typeof raw.detailUrl === "string" && raw.detailUrl.trim()) {
    const clean = raw.detailUrl.trim();
    if (!isSafeHttpUrl(clean)) {
      return { valid: false, error: "Tautan detail harus diawali http:// atau https://." };
    }
    detailUrl = clean;
  }

  let imageUrl: string | null = null;
  if (typeof raw.imageUrl === "string" && raw.imageUrl.trim()) {
    const clean = raw.imageUrl.trim();
    if (!isSafeImageUrl(clean)) {
      return { valid: false, error: "URL gambar prestasi tidak valid." };
    }
    imageUrl = clean;
  }

  const imageAlt =
    typeof raw.imageAlt === "string" && raw.imageAlt.trim()
      ? raw.imageAlt.trim().slice(0, 140)
      : undefined;

  return {
    valid: true,
    data: {
      year,
      title,
      recipients,
      description,
      detailUrl,
      imageUrl,
      imageAlt,
    },
  };
}

export function applyAchievementChangeRequest(
  items: readonly AchievementItem[],
  req: AchievementChangeRequest,
): AchievementItem[] {
  if (req.actionType === "delete") {
    return items.filter((item) => item.id !== req.achievementId);
  }

  const patch = req.proposedPatch;
  if (!patch) return [...items];

  return items.map((item) => {
    if (item.id !== req.achievementId) return item;
    return {
      ...item,
      year: patch.year !== undefined ? patch.year : item.year,
      title: patch.title !== undefined ? patch.title : item.title,
      recipients: patch.recipients !== undefined ? patch.recipients : item.recipients,
      description: patch.description !== undefined ? patch.description : item.description,
      detailUrl: patch.detailUrl !== undefined ? patch.detailUrl : item.detailUrl,
    };
  });
}

export function validateCourseInput(raw: Record<string, unknown>): {
  valid: boolean;
  error?: string;
  data?: Omit<CustomCourseRecord, "id" | "updatedBy">;
} {
  const facultyRaw = typeof raw.faculty === "string" ? raw.faculty.trim() : "";
  if (!VALID_FACULTY_SET.has(facultyRaw)) {
    return { valid: false, error: "Kode fakultas/sekolah tidak valid." };
  }
  const faculty = facultyRaw as FacultyCode;

  const semesterLabel =
    typeof raw.semesterLabel === "string" ? raw.semesterLabel.trim() : "";
  if (semesterLabel.length < 2 || semesterLabel.length > 60) {
    return {
      valid: false,
      error: "Nama semester/jalur harus antara 2 sampai 60 karakter.",
    };
  }

  const code = typeof raw.code === "string" ? raw.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9-]{3,16}$/.test(code)) {
    return {
      valid: false,
      error: "Kode mata kuliah 3-16 karakter (huruf kapital, angka, atau tanda hubung).",
    };
  }

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (name.length < 3 || name.length > 120) {
    return {
      valid: false,
      error: "Nama mata kuliah harus antara 3 sampai 120 karakter.",
    };
  }

  const sks = Number(raw.sks);
  if (!Number.isInteger(sks) || sks < 1 || sks > 6) {
    return { valid: false, error: "SKS harus bilangan bulat antara 1 sampai 6." };
  }

  const description = typeof raw.description === "string" ? raw.description.trim() : "";
  if (description.length > 500) {
    return { valid: false, error: "Deskripsi maksimal 500 karakter." };
  }

  let driveUrl: string | null = null;
  if (typeof raw.driveUrl === "string" && raw.driveUrl.trim()) {
    const clean = raw.driveUrl.trim();
    if (!isSafeHttpUrl(clean)) {
      return {
        valid: false,
        error: "Tautan Google Drive harus diawali http:// atau https://.",
      };
    }
    driveUrl = clean;
  }

  return {
    valid: true,
    data: {
      faculty,
      semesterLabel,
      code,
      name,
      sks,
      description,
      driveUrl,
    },
  };
}

export function validateFacultyProfileInput(raw: Record<string, unknown>): {
  valid: boolean;
  error?: string;
  data?: FacultyOverrideRecord;
} {
  const facultyRaw = typeof raw.faculty === "string" ? raw.faculty.trim() : "";
  if (!VALID_FACULTY_SET.has(facultyRaw)) {
    return { valid: false, error: "Kode fakultas/sekolah tidak valid." };
  }
  const faculty = facultyRaw as FacultyCode;

  const fullName = typeof raw.fullName === "string" ? raw.fullName.trim() : "";
  if (fullName.length < 3 || fullName.length > 140) {
    return {
      valid: false,
      error: "Nama lengkap fakultas harus antara 3 sampai 140 karakter.",
    };
  }

  let description: string | null = null;
  if (typeof raw.description === "string" && raw.description.trim()) {
    const clean = raw.description.trim();
    if (clean.length > 800) {
      return { valid: false, error: "Deskripsi fakultas maksimal 800 karakter." };
    }
    description = clean;
  }

  let officialUrl: string | null = null;
  if (typeof raw.officialUrl === "string" && raw.officialUrl.trim()) {
    const clean = raw.officialUrl.trim();
    if (!isSafeHttpUrl(clean)) {
      return {
        valid: false,
        error: "URL resmi fakultas harus diawali http:// atau https://.",
      };
    }
    officialUrl = clean;
  }

  const programs: StudyProgram[] = [];
  if (Array.isArray(raw.programs)) {
    for (const entry of raw.programs) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as { name?: unknown; officialUrl?: unknown };
      const pName = typeof obj.name === "string" ? obj.name.trim() : "";
      const pUrl = typeof obj.officialUrl === "string" ? obj.officialUrl.trim() : "";
      if (!pName) continue;
      if (pUrl && !isSafeHttpUrl(pUrl)) {
        return {
          valid: false,
          error: `URL prodi "${pName}" harus diawali http:// atau https://.`,
        };
      }
      programs.push({
        name: pName.slice(0, 100),
        officialUrl: pUrl || "https://itb.ac.id/",
      });
    }
  }

  return {
    valid: true,
    data: {
      faculty,
      fullName,
      description,
      officialUrl,
      programs,
    },
  };
}

function makeSemesterId(label: string): string {
  return (
    label
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "semester"
  );
}

/**
 * Menggabungkan kurikulum statis di src/data/courses.ts dengan materi tambahan/pembaruan
 * yang diunggah oleh Admin atau Anggota bertag fakultas yang sesuai.
 */
export function mergeFacultyCatalog(
  faculty: FacultyCode,
  customCourses: readonly CustomCourseRecord[],
): MergedFacultyCatalog {
  const baseCurriculum = facultyCurricula[faculty];
  const coursesMap: Record<string, CourseItem> = { ...coursesByCode };
  const driveLinksMap: Record<string, string | null> = { ...courseDriveLinks };
  const customIdsByCode: Record<string, string> = {};

  if (baseCurriculum?.driveUrlOverrides) {
    for (const [code, url] of Object.entries(baseCurriculum.driveUrlOverrides)) {
      driveLinksMap[code] = url;
    }
  }

  const semesters: { id: string; label: string; courseCodes: string[] }[] =
    baseCurriculum
      ? baseCurriculum.semesters.map((s) => ({
          id: s.id,
          label: s.label,
          courseCodes: [...s.courseCodes],
        }))
      : [];

  const relevantCustom = customCourses.filter((c) => c.faculty === faculty);
  for (const item of relevantCustom) {
    const existing = coursesMap[item.code];
    const semesterList = existing
      ? Array.from(new Set([...existing.semester, item.semesterLabel]))
      : [item.semesterLabel];

    coursesMap[item.code] = {
      code: item.code,
      name: item.name,
      sks: item.sks,
      semester: semesterList,
      description:
        item.description || existing?.description || "Materi unggahan kontributor Ikasatu.",
      hasDriveFolder: item.driveUrl !== null,
    };

    driveLinksMap[item.code] = item.driveUrl;
    customIdsByCode[item.code] = item.id;

    let targetSem = semesters.find(
      (s) => s.label.toLowerCase() === item.semesterLabel.toLowerCase(),
    );
    if (!targetSem) {
      targetSem = {
        id: makeSemesterId(item.semesterLabel),
        label: item.semesterLabel,
        courseCodes: [],
      };
      semesters.push(targetSem);
    }
    if (!targetSem.courseCodes.includes(item.code)) {
      targetSem.courseCodes.push(item.code);
    }
  }

  return {
    semesters,
    coursesMap,
    driveLinksMap,
    customIdsByCode,
  };
}

export function mergeFacultyInfo(
  base: FacultyInfo,
  override?: FacultyOverrideRecord | null,
): FacultyInfo {
  if (!override) return base;
  return {
    ...base,
    fullName: override.fullName || base.fullName,
    description: override.description,
    officialUrl: override.officialUrl,
    programs: override.programs,
  };
}

// =============================================================================
// Penyimpanan Lokal Defensif (Aktif otomatis bila Supabase .env.local kosong)
// =============================================================================

const ACH_STORAGE_KEY = "acads_demo_achievements_v2";
const ACH_REQ_STORAGE_KEY = "acads_demo_ach_requests_v1";
const COURSES_STORAGE_KEY = "acads_demo_courses_v1";
const FACULTIES_STORAGE_KEY = "acads_demo_faculties_v1";
const DUMP_PHOTOS_STORAGE_KEY = "acads_demo_dump_photos_v1";

function safeReadArray<T>(key: string, fallback: () => T[]): T[] {
  if (typeof window === "undefined") return fallback();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : fallback();
  } catch {
    return fallback();
  }
}

function safeWriteArray<T>(key: string, data: readonly T[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Abaikan jika storage penuh
  }
}

export function loadDemoAchievements(): AchievementItem[] {
  return safeReadArray<AchievementItem>(ACH_STORAGE_KEY, () =>
    SEED_ACHIEVEMENTS.map((a) => ({ ...a, recipients: [...a.recipients] })),
  );
}

export function saveDemoAchievements(items: readonly AchievementItem[]): void {
  safeWriteArray(ACH_STORAGE_KEY, items);
}

export function loadDemoAchievementRequests(): AchievementChangeRequest[] {
  return safeReadArray<AchievementChangeRequest>(ACH_REQ_STORAGE_KEY, () => []);
}

export function saveDemoAchievementRequests(
  reqs: readonly AchievementChangeRequest[],
): void {
  safeWriteArray(ACH_REQ_STORAGE_KEY, reqs);
}

export function loadDemoCustomCourses(): CustomCourseRecord[] {
  return safeReadArray<CustomCourseRecord>(COURSES_STORAGE_KEY, () => []);
}

export function saveDemoCustomCourses(courses: readonly CustomCourseRecord[]): void {
  safeWriteArray(COURSES_STORAGE_KEY, courses);
}

export function loadDemoFacultyOverrides(): FacultyOverrideRecord[] {
  return safeReadArray<FacultyOverrideRecord>(FACULTIES_STORAGE_KEY, () => []);
}

export function saveDemoFacultyOverrides(
  overrides: readonly FacultyOverrideRecord[],
): void {
  safeWriteArray(FACULTIES_STORAGE_KEY, overrides);
}

export function loadDemoDumpPhotos(): DumpPhotoItem[] {
  return safeReadArray<DumpPhotoItem>(DUMP_PHOTOS_STORAGE_KEY, () =>
    DUMP_SAMPLE_PHOTOS.map((photo, index) => ({
      ...photo,
      // Foto pertama dimiliki akun Anggota STEI-K Demo agar bisa langsung uji edit milik sendiri
      ownerUserId: index === 0 ? "demo-anggota-1" : "demo-other-user",
    })),
  );
}

export function saveDemoDumpPhotos(photos: readonly DumpPhotoItem[]): void {
  safeWriteArray(DUMP_PHOTOS_STORAGE_KEY, photos);
}
