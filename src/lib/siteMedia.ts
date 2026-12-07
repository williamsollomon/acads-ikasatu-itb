/**
 * =============================================================================
 * PANDUAN ADMIN — KONFIGURASI MEDIA HERO & FOOTER (src/lib/siteMedia.ts)
 * =============================================================================
 * - Mengatur URL Foto Preview Hero (/academic), Foto Background Hero (/academic),
 *   dan Foto Background Footer agar dapat diganti langsung oleh Admin lewat website.
 * - Saat Supabase terhubung, nilai tersimpan permanen di tabel `site_settings`
 *   dengan key `site_media` (file disimpan ke Google Drive folder Aset Website
 *   atau fallback Supabase Storage `member-media/site-assets/...`).
 * =============================================================================
 */

import { siteConfig } from "@/data/site";

export interface SiteMediaConfig {
  heroPhotoUrl: string;
  heroPhotoCaption: string;
  heroBgUrl: string;
  footerBgUrl: string;
}

export const DEFAULT_SITE_MEDIA: SiteMediaConfig = {
  heroPhotoUrl: siteConfig.media.heroPhoto,
  heroPhotoCaption: "IKASATU ITB • CAM WILLIAM",
  heroBgUrl: siteConfig.media.heroPhoto,
  footerBgUrl: siteConfig.media.footerPhoto,
};

const DEMO_SITE_MEDIA_STORAGE_KEY = "acads_ikasatu_site_media_v1";

/**
 * Memastikan URL gambar aman (hanya path relatif `/...`, `https://`, `http://`, atau `data:image/`).
 */
export function isSafeMediaUrl(rawUrl: string): boolean {
  const clean = rawUrl.trim();
  if (!clean) return false;
  if (clean.startsWith("/") && !clean.startsWith("//")) {
    return clean.length <= 600;
  }
  if (clean.startsWith("https://") || clean.startsWith("http://")) {
    return clean.length <= 600;
  }
  if (/^data:image\/(webp|png|jpeg|jpg);base64,/i.test(clean)) {
    return clean.length <= 2_500_000;
  }
  return false;
}

function validateUrlField(
  rawValue: unknown,
  fallback: string,
  fieldLabel: string,
): { ok: true; value: string } | { ok: false; error: string } {
  if (rawValue === undefined || rawValue === null) {
    return { ok: true, value: fallback };
  }
  if (typeof rawValue !== "string") {
    return { ok: false, error: `Format ${fieldLabel} tidak valid.` };
  }
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { ok: true, value: fallback };
  }
  if (!isSafeMediaUrl(trimmed)) {
    return {
      ok: false,
      error: `URL ${fieldLabel} harus berupa tautan gambar HTTPS atau path aset yang valid.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateSiteMedia(raw: unknown): {
  valid: boolean;
  media?: SiteMediaConfig;
  error?: string;
} {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Payload media website tidak valid." };
  }

  const obj = raw as Record<string, unknown>;
  const heroPhotoRes = validateUrlField(
    obj.heroPhotoUrl,
    DEFAULT_SITE_MEDIA.heroPhotoUrl,
    "Foto Preview Hero",
  );
  if (!heroPhotoRes.ok) {
    return { valid: false, error: heroPhotoRes.error };
  }

  const heroBgRes = validateUrlField(
    obj.heroBgUrl,
    DEFAULT_SITE_MEDIA.heroBgUrl,
    "Background Hero",
  );
  if (!heroBgRes.ok) {
    return { valid: false, error: heroBgRes.error };
  }

  const footerBgRes = validateUrlField(
    obj.footerBgUrl,
    DEFAULT_SITE_MEDIA.footerBgUrl,
    "Background Footer",
  );
  if (!footerBgRes.ok) {
    return { valid: false, error: footerBgRes.error };
  }

  const rawCaption =
    typeof obj.heroPhotoCaption === "string"
      ? obj.heroPhotoCaption.trim().slice(0, 60)
      : DEFAULT_SITE_MEDIA.heroPhotoCaption;

  return {
    valid: true,
    media: {
      heroPhotoUrl: heroPhotoRes.value,
      heroPhotoCaption: rawCaption,
      heroBgUrl: heroBgRes.value,
      footerBgUrl: footerBgRes.value,
    },
  };
}

export function loadDemoSiteMedia(): SiteMediaConfig {
  if (typeof window === "undefined") {
    return { ...DEFAULT_SITE_MEDIA };
  }

  try {
    const raw = window.localStorage.getItem(DEMO_SITE_MEDIA_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SITE_MEDIA };
    const parsed = JSON.parse(raw) as unknown;
    const validation = validateSiteMedia(parsed);
    if (validation.valid && validation.media) {
      return validation.media;
    }
  } catch {
    // Abaikan JSON rusak dan pakai bawaan
  }

  return { ...DEFAULT_SITE_MEDIA };
}

export function saveDemoSiteMedia(media: SiteMediaConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      DEMO_SITE_MEDIA_STORAGE_KEY,
      JSON.stringify(media),
    );
  } catch {
    // Abaikan kuota penyimpanan penuh
  }
}
