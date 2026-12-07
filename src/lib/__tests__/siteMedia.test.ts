import { describe, expect, it } from "vitest";
import { DEFAULT_SITE_MEDIA, validateSiteMedia } from "@/lib/siteMedia";

describe("konfigurasi media Hero & Footer website", () => {
  it("memuat nilai bawaan valid untuk Hero dan Footer", () => {
    expect(DEFAULT_SITE_MEDIA.heroPhotoUrl).toBe("/images/hero-ikasatu.webp");
    expect(DEFAULT_SITE_MEDIA.footerBgUrl).toBe("/images/footer-ikasatu.webp");
    expect(DEFAULT_SITE_MEDIA.heroPhotoCaption).toBe("IKASATU ITB • CAM WILLIAM");
  });

  it("menerima URL HTTPS, path relatif, dan memangkas caption maksimal 60 karakter", () => {
    const res = validateSiteMedia({
      heroPhotoUrl: "https://example.com/hero.webp",
      heroPhotoCaption: "  Foto Angkatan 2026  ",
      heroBgUrl: "/api/media/gdrive/abc1234567890",
      footerBgUrl: "",
    });
    expect(res.valid).toBe(true);
    expect(res.media).toEqual({
      heroPhotoUrl: "https://example.com/hero.webp",
      heroPhotoCaption: "Foto Angkatan 2026",
      heroBgUrl: "/api/media/gdrive/abc1234567890",
      footerBgUrl: DEFAULT_SITE_MEDIA.footerBgUrl,
    });
  });

  it("menolak skema URL berbahaya seperti javascript:", () => {
    const res = validateSiteMedia({
      heroPhotoUrl: "javascript:alert(1)",
    });
    expect(res.valid).toBe(false);
  });
});
