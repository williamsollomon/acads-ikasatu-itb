import { cookies } from "next/headers";
import sharp from "sharp";
import { FACULTY_CODES, type FacultyCode } from "@/data/faculties";
import type { MemberAcademicStatus, MemberItem, MemberRoleType } from "@/data/members";
import {
  DEFAULT_COSMETIC_TAGS,
  type AccessTag,
  type AccountRole,
  type AuthUser,
  type CosmeticTagItem,
  type CosmeticTagTone,
} from "@/lib/auth";
import {
  getAllowedAdminEmails,
  getSupabaseAdminClient,
  isSupabaseConfigured,
} from "@/lib/supabaseServer";

export const SESSION_COOKIE = "acads_session_token";
export const MEMBER_MEDIA_BUCKET = "member-media";

export interface ProfileRow {
  id: string;
  email: string;
  role: AccountRole;
  member_id: string;
  name: string;
  year: number;
  academic_status: MemberAcademicStatus;
  role_type: MemberRoleType;
  faculty: string;
  major: string;
  quote: string;
  bio: string;
  photo_url: string | null;
  bg_color: string;
  bg_image_url: string | null;
  profile_url: string | null;
  profile_label: string | null;
  cosmetic_tags: string[] | null;
  access_tags: unknown;
}

const VALID_FACULTY_SET = new Set<string>(FACULTY_CODES);

export function parseAccessTagsJson(raw: unknown): AccessTag[] {
  if (!Array.isArray(raw)) return [];
  const result: AccessTag[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as { faculty?: unknown; major?: unknown };
    if (typeof obj.faculty === "string" && VALID_FACULTY_SET.has(obj.faculty)) {
      result.push({
        faculty: obj.faculty as FacultyCode,
        major: typeof obj.major === "string" ? obj.major.trim() || null : null,
      });
    }
  }
  return result;
}

export function rowToMemberItem(row: ProfileRow): MemberItem {
  const safeFaculty: FacultyCode = VALID_FACULTY_SET.has(row.faculty)
    ? (row.faculty as FacultyCode)
    : "STEI-K";

  return {
    id: row.member_id,
    year: row.year,
    academicStatus: row.academic_status === "Alumni" ? "Alumni" : "Mahasiswa",
    roleType: row.role_type === "pj" ? "pj" : "anggota",
    accountRole: row.role === "admin" ? "admin" : "anggota",
    email: row.email,
    name: row.name,
    faculty: safeFaculty,
    major: row.major || "",
    quote: row.quote || "",
    bio: row.bio || "",
    photoUrl: row.photo_url ?? null,
    bgColor: row.bg_color || "#524352",
    bgImageUrl: row.bg_image_url ?? null,
    profileUrl: row.profile_url ?? null,
    profileLabel: row.profile_label ?? undefined,
    cosmeticTags: Array.isArray(row.cosmetic_tags) ? row.cosmetic_tags : [],
    accessTags: parseAccessTagsJson(row.access_tags),
  };
}

export function rowToAuthUser(row: ProfileRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    role: row.role === "admin" ? "admin" : "anggota",
    memberId: row.member_id,
    name: row.name,
    cosmeticTags: Array.isArray(row.cosmetic_tags) ? row.cosmetic_tags : [],
    accessTags: parseAccessTagsJson(row.access_tags),
  };
}

export async function getCurrentSessionUser(): Promise<AuthUser | null> {
  if (!isSupabaseConfigured()) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const adminClient = getSupabaseAdminClient();
  const { data: userData, error } = await adminClient.auth.getUser(token);
  if (error || !userData.user) return null;

  const authUserId = userData.user.id;
  const email = (userData.user.email ?? "").toLowerCase();

  const { data: profile } = await adminClient
    .from("profiles")
    .select("*")
    .eq("id", authUserId)
    .maybeSingle();

  if (profile) {
    return rowToAuthUser(profile as ProfileRow);
  }

  // Fallback jika admin dibuat langsung di Supabase Auth sebelum ada baris profil
  const allowlist = getAllowedAdminEmails();
  const isFallbackAdmin = allowlist.length === 0 || (email && allowlist.includes(email));
  if (isFallbackAdmin) {
    return {
      id: authUserId,
      email,
      role: "admin",
      memberId: `admin-${authUserId.slice(0, 8)}`,
      name: email.split("@")[0] || "Admin",
      cosmeticTags: [],
      accessTags: [],
    };
  }

  return null;
}

export async function loadTagCatalogFromSupabase(): Promise<CosmeticTagItem[]> {
  if (!isSupabaseConfigured()) {
    return [...DEFAULT_COSMETIC_TAGS];
  }
  const adminClient = getSupabaseAdminClient();
  const { data } = await adminClient
    .from("tag_catalog")
    .select("slug, label, tone")
    .order("created_at", { ascending: true });

  if (!data || data.length === 0) {
    return [...DEFAULT_COSMETIC_TAGS];
  }

  return data.map((row) => ({
    slug: String(row.slug),
    label: String(row.label),
    tone: (row.tone as CosmeticTagTone) || "stone",
  }));
}

export async function sanitizeMemberMediaBuffer(
  inputBuffer: Buffer,
): Promise<Buffer> {
  const meta = await sharp(inputBuffer, { failOn: "error" }).metadata();
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) {
    throw new Error("Format gambar harus JPG, PNG, atau WebP.");
  }

  return sharp(inputBuffer, { failOn: "error" })
    .rotate()
    .resize({
      width: 1400,
      height: 1400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();
}
