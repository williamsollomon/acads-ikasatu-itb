/**
 * =============================================================================
 * PANDUAN ADMIN — ATURAN PERAN, HAK AKSES, & TAG (src/lib/auth.ts)
 * =============================================================================
 * - Mengatur izin antara peran `admin` vs `anggota`:
 *   - Admin: akses penuh seluruh halaman, moderasi /dump, edit langsung prestasi,
 *     kelola anggota & tag, serta edit nomor CP Hubungi Kami.
 *   - Anggota: unggah/edit foto /dump milik sendiri, tambah prestasi (edit/hapus
 *     butuh persetujuan Admin), edit profil pribadi di /anggota, serta kelola
 *     pustaka & info prodi sesuai Tag Fakultas/Prodi miliknya.
 * =============================================================================
 */

import {
  FACULTY_CODES,
  getProgramOptionsForFaculty,
  TPB_MAJOR_OPTION,
  type FacultyCode,
} from "@/data/faculties";

export type AccountRole = "admin" | "anggota";

export const COSMETIC_TAG_TONES = [
  "rose",
  "terracotta",
  "amber",
  "olive",
  "emerald",
  "teal",
  "sky",
  "blue",
  "indigo",
  "violet",
  "slate",
  "stone",
] as const;

export type CosmeticTagTone = (typeof COSMETIC_TAG_TONES)[number];

export interface CosmeticTagToneMeta {
  label: string;
  badgeClass: string;
  swatchColor: string;
  swatchBorder: string;
}

export const COSMETIC_TAG_TONE_META: Record<CosmeticTagTone, CosmeticTagToneMeta> = {
  rose: {
    label: "Mawar",
    badgeClass: "bg-[#F6F0F1] text-[#6E4A52] border-[#E6D9DC]",
    swatchColor: "#C9A4AC",
    swatchBorder: "#B38A93",
  },
  terracotta: {
    label: "Terakota",
    badgeClass: "bg-[#F7F0EC] text-[#754B3E] border-[#E8D8CF]",
    swatchColor: "#C69888",
    swatchBorder: "#B07F6E",
  },
  amber: {
    label: "Hangat",
    badgeClass: "bg-[#F7F3EA] text-[#6E5A38] border-[#E6DEC9]",
    swatchColor: "#C9B282",
    swatchBorder: "#B39B68",
  },
  olive: {
    label: "Zaitun",
    badgeClass: "bg-[#F3F4EC] text-[#535A3B] border-[#DFDFCE]",
    swatchColor: "#A9B08A",
    swatchBorder: "#929A72",
  },
  emerald: {
    label: "Sage",
    badgeClass: "bg-[#EFF4F1] text-[#3B5447] border-[#D7E2DC]",
    swatchColor: "#8FAE9E",
    swatchBorder: "#769786",
  },
  teal: {
    label: "Teal Redup",
    badgeClass: "bg-[#EEF4F4] text-[#38575A] border-[#D3E2E3]",
    swatchColor: "#89AEB2",
    swatchBorder: "#70969B",
  },
  sky: {
    label: "Langit Pucat",
    badgeClass: "bg-[#EFF4F7] text-[#3B5368] border-[#D6E2EB]",
    swatchColor: "#91AEC7",
    swatchBorder: "#7897B2",
  },
  blue: {
    label: "Biru Klasik",
    badgeClass: "bg-[#EFF2F7] text-[#3B4E6B] border-[#D8E0EC]",
    swatchColor: "#8EA2C2",
    swatchBorder: "#758AAD",
  },
  indigo: {
    label: "Indigo",
    badgeClass: "bg-[#F1F1F7] text-[#45476B] border-[#DCDCEB]",
    swatchColor: "#989AC2",
    swatchBorder: "#8082AD",
  },
  violet: {
    label: "Lavender",
    badgeClass: "bg-[#F4F0F7] text-[#5B486E] border-[#E2D9EB]",
    swatchColor: "#AF9AC4",
    swatchBorder: "#9881AF",
  },
  slate: {
    label: "Slate",
    badgeClass: "bg-[#F1F2F4] text-[#454A54] border-[#DCDEE3]",
    swatchColor: "#9EA4B0",
    swatchBorder: "#858C9A",
  },
  stone: {
    label: "Netral",
    badgeClass: "bg-[#F4F2EE] text-[#544F47] border-[#E2DDD4]",
    swatchColor: "#B5AEA2",
    swatchBorder: "#9C9588",
  },
};

export interface CosmeticTagItem {
  slug: string;
  label: string;
  tone: CosmeticTagTone;
}

export interface AccessTag {
  faculty: FacultyCode;
  major?: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  role: AccountRole;
  memberId: string;
  name: string;
  cosmeticTags: string[];
  accessTags: AccessTag[];
}

export const DEFAULT_COSMETIC_TAGS: readonly CosmeticTagItem[] = [
  { slug: "si-imut", label: "si imut", tone: "rose" },
  { slug: "pelawak", label: "pelawak", tone: "amber" },
  { slug: "ambiezz-abiezz", label: "ambiezz abiezz", tone: "blue" },
  { slug: "bossy", label: "bossy", tone: "slate" },
] as const;

export const MEMBER_BG_COLOR_PRESETS: readonly { label: string; hex: string }[] = [
  { label: "Plum Klasik", hex: "#524352" },
  { label: "Sage Tenang", hex: "#3F4C46" },
  { label: "Slate Malam", hex: "#41485B" },
  { label: "Sepia Hangat", hex: "#56473D" },
  { label: "Violet Gelap", hex: "#4A3F55" },
  { label: "Pine Tua", hex: "#2E3A40" },
  { label: "Terracotta Redup", hex: "#5A4440" },
] as const;

export function isAdmin(user: AuthUser | null | undefined): boolean {
  return Boolean(user && user.role === "admin");
}

export function canEditMemberProfile(
  user: AuthUser | null | undefined,
  memberId: string,
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return Boolean(memberId && user.memberId === memberId);
}

export function canManageTagsAndRoles(
  user: AuthUser | null | undefined,
): boolean {
  return isAdmin(user);
}

export function canManageFacultyAccess(
  user: AuthUser | null | undefined,
  faculty: FacultyCode,
): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return user.accessTags.some((tag) => tag.faculty === faculty);
}

export function canAddAchievement(
  user: AuthUser | null | undefined,
): boolean {
  return Boolean(user);
}

export function canMutateAchievementDirectly(
  user: AuthUser | null | undefined,
): boolean {
  return isAdmin(user);
}

export function canEditDumpPhoto(
  user: AuthUser | null | undefined,
  _ownerUserId?: string | null,
): boolean {
  return Boolean(user);
}

export function formatAccessTagLabel(tag: AccessTag): string {
  const cleanMajor = tag.major?.trim();
  return cleanMajor ? `${tag.faculty} · ${cleanMajor}` : tag.faculty;
}

export function slugifyTagLabel(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function buildInitialAccessTagsForMember(
  faculty: FacultyCode,
  major: string,
): AccessTag[] {
  const cleanMajor = major.trim();
  if (!cleanMajor || cleanMajor === TPB_MAJOR_OPTION) {
    return [{ faculty, major: null }];
  }
  return [{ faculty, major: cleanMajor }];
}

export function syncOwnFacultyMajorAccessTags(
  currentTags: readonly AccessTag[] | undefined,
  ownFaculty: FacultyCode,
  nextMajor: string,
): AccessTag[] {
  const cleanMajor = nextMajor.trim();
  const normalizedMajor =
    !cleanMajor || cleanMajor === TPB_MAJOR_OPTION ? null : cleanMajor;

  const list = [...(currentTags ?? [])];
  let updated = false;
  const nextList = list.map((tag) => {
    if (tag.faculty === ownFaculty && !updated) {
      updated = true;
      return { faculty: ownFaculty, major: normalizedMajor };
    }
    return { ...tag };
  });

  if (!updated) {
    nextList.unshift({ faculty: ownFaculty, major: normalizedMajor });
  }

  return nextList;
}

export function syncOwnFacultyAccessTags(
  currentTags: readonly AccessTag[] | undefined,
  previousFaculty: FacultyCode,
  nextFaculty: FacultyCode,
  nextMajor: string,
): AccessTag[] {
  if (previousFaculty === nextFaculty) {
    return syncOwnFacultyMajorAccessTags(currentTags, nextFaculty, nextMajor);
  }

  const cleanMajor = nextMajor.trim();
  const normalizedMajor =
    !cleanMajor || cleanMajor === TPB_MAJOR_OPTION ? null : cleanMajor;

  const list = [...(currentTags ?? [])];
  const filtered = list.filter((tag) => tag.faculty !== previousFaculty);
  const hasNext = filtered.some((tag) => tag.faculty === nextFaculty);

  if (hasNext) {
    return filtered.map((tag) =>
      tag.faculty === nextFaculty
        ? { faculty: nextFaculty, major: normalizedMajor }
        : { ...tag },
    );
  }

  return [
    { faculty: nextFaculty, major: normalizedMajor },
    ...filtered.map((tag) => ({ ...tag })),
  ];
}

export interface SelfProfilePatchResult {
  name?: string;
  faculty?: FacultyCode;
  major?: string;
  quote?: string;
  bio?: string;
  photoUrl?: string | null;
  bgColor?: string;
  bgImageUrl?: string | null;
  profileUrl?: string | null;
  profileLabel?: string | null;
  instagram?: string | null;
  lineId?: string | null;
  cosmeticTags?: string[];
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * Membersihkan input username Instagram agar rapi tanpa awalan `@` atau URL penuh.
 */
export function normalizeInstagramHandle(raw: string): string | null {
  const trimmed = raw
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/\/.*$/, "")
    .replace(/^@+/, "");
  if (!trimmed) return null;
  const clean = trimmed.replace(/[^a-zA-Z0-9._]/g, "").slice(0, 40);
  return clean.length > 0 ? clean : null;
}

/**
 * Membangun URL profil Instagram dari username.
 */
export function buildInstagramUrl(handle: string): string {
  const normalized = normalizeInstagramHandle(handle);
  return normalized ? `https://instagram.com/${normalized}` : "#";
}

/**
 * Membersihkan input edit profil oleh anggota biasa.
 * Secara ketat hanya meloloskan field profil pribadi, kontak opsional, Tag Biasa dari katalog,
 * serta `major` bila berada dalam daftar prodi resmi fakultas milik anggota tersebut.
 */
export function sanitizeSelfProfilePatch(
  rawInput: Record<string, unknown>,
  allowedTagSlugs: readonly string[],
  allowedMajorsForOwnFaculty?: readonly string[],
): SelfProfilePatchResult {
  const patch: SelfProfilePatchResult = {};

  if (typeof rawInput.name === "string") {
    const clean = rawInput.name.trim().slice(0, 80);
    if (clean.length > 0) patch.name = clean;
  }

  if (typeof rawInput.faculty === "string") {
    const cleanFaculty = rawInput.faculty.trim();
    if ((FACULTY_CODES as readonly string[]).includes(cleanFaculty)) {
      patch.faculty = cleanFaculty as FacultyCode;
    }
  }

  const allowedMajors = patch.faculty
    ? getProgramOptionsForFaculty(patch.faculty)
    : allowedMajorsForOwnFaculty;

  if (
    typeof rawInput.major === "string" &&
    allowedMajors &&
    allowedMajors.length > 0
  ) {
    const cleanMajor = rawInput.major.trim();
    if (allowedMajors.includes(cleanMajor)) {
      patch.major = cleanMajor;
    }
  }

  if (typeof rawInput.quote === "string") {
    patch.quote = rawInput.quote.trim().slice(0, 180);
  }

  if (typeof rawInput.bio === "string") {
    patch.bio = rawInput.bio.trim().slice(0, 420);
  }

  if (rawInput.photoUrl === null) {
    patch.photoUrl = null;
  } else if (typeof rawInput.photoUrl === "string") {
    const clean = rawInput.photoUrl.trim();
    patch.photoUrl = clean.length > 0 ? clean : null;
  }

  if (typeof rawInput.bgColor === "string" && HEX_COLOR_RE.test(rawInput.bgColor.trim())) {
    patch.bgColor = rawInput.bgColor.trim().toUpperCase();
  }

  if (rawInput.bgImageUrl === null) {
    patch.bgImageUrl = null;
  } else if (typeof rawInput.bgImageUrl === "string") {
    const clean = rawInput.bgImageUrl.trim();
    patch.bgImageUrl = clean.length > 0 ? clean : null;
  }

  if (rawInput.profileUrl === null) {
    patch.profileUrl = null;
  } else if (typeof rawInput.profileUrl === "string") {
    const clean = rawInput.profileUrl.trim().slice(0, 300);
    if (
      clean === "" ||
      clean.startsWith("https://") ||
      clean.startsWith("http://") ||
      clean.startsWith("/")
    ) {
      patch.profileUrl = clean.length > 0 ? clean : null;
    }
  }

  if (rawInput.profileLabel === null) {
    patch.profileLabel = null;
  } else if (typeof rawInput.profileLabel === "string") {
    const clean = rawInput.profileLabel.trim().slice(0, 40);
    patch.profileLabel = clean.length > 0 ? clean : null;
  }

  if (rawInput.instagram === null) {
    patch.instagram = null;
  } else if (typeof rawInput.instagram === "string") {
    patch.instagram = normalizeInstagramHandle(rawInput.instagram);
  }

  if (rawInput.lineId === null) {
    patch.lineId = null;
  } else if (typeof rawInput.lineId === "string") {
    const clean = rawInput.lineId.trim().replace(/\s+/g, "").slice(0, 40);
    patch.lineId = clean.length > 0 ? clean : null;
  }

  if (Array.isArray(rawInput.cosmeticTags)) {
    const allowedSet = new Set(allowedTagSlugs);
    const nextTags: string[] = [];
    for (const item of rawInput.cosmeticTags) {
      if (typeof item === "string" && allowedSet.has(item) && !nextTags.includes(item)) {
        nextTags.push(item);
      }
    }
    patch.cosmeticTags = nextTags;
  }

  return patch;
}

export function normalizeCosmeticTagsFromCatalog(
  tagSlugs: readonly string[] | undefined,
  catalog: readonly CosmeticTagItem[],
): CosmeticTagItem[] {
  if (!tagSlugs || tagSlugs.length === 0) return [];
  const bySlug = new Map(catalog.map((t) => [t.slug, t]));
  const result: CosmeticTagItem[] = [];
  for (const slug of tagSlugs) {
    const found = bySlug.get(slug);
    if (found) {
      result.push(found);
    } else if (slug.trim()) {
      result.push({
        slug,
        label: slug.replace(/-/g, " "),
        tone: "stone",
      });
    }
  }
  return result;
}
