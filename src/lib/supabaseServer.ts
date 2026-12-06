import { createHash } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const DUMP_PENDING_BUCKET = "dump-pending";
export const DUMP_APPROVED_BUCKET = "dump-approved";
export const DUMP_ADMIN_COOKIE = "acads_dump_admin_token";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

export function getSupabaseAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    throw new Error("Konfigurasi Supabase server belum lengkap.");
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getSupabaseAnonClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    throw new Error("Konfigurasi Supabase publik belum lengkap.");
  }

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function hashVisitorIdentifier(rawIp: string): string {
  const salt = process.env.DUMP_HASH_SALT?.trim() || "acads-ikasatu-dump-salt";
  return createHash("sha256").update(`${salt}:${rawIp}`).digest("hex").slice(0, 32);
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown-local";
}

export function getAllowedAdminEmails(): string[] {
  const raw = process.env.DUMP_ADMIN_EMAILS?.trim();
  if (!raw) return [];
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export async function verifyAdminAccessToken(
  accessToken: string | undefined,
): Promise<{ ok: boolean; email?: string }> {
  if (!accessToken || !isSupabaseConfigured()) {
    return { ok: false };
  }

  const adminClient = getSupabaseAdminClient();
  const { data, error } = await adminClient.auth.getUser(accessToken);

  if (error || !data.user?.email) {
    return { ok: false };
  }

  const email = data.user.email.toLowerCase();
  const allowlist = getAllowedAdminEmails();
  if (allowlist.length > 0 && !allowlist.includes(email)) {
    return { ok: false };
  }

  return { ok: true, email };
}

export function buildPublicApprovedUrl(storagePath: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") || "";
  return `${base}/storage/v1/object/public/${DUMP_APPROVED_BUCKET}/${storagePath}`;
}
