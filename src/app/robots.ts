import type { MetadataRoute } from "next";
import { resolveProductionSiteUrl } from "@/lib/siteUrl";

/**
 * Aturan crawling mesin pencari untuk halaman publik vs jalur admin/API.
 */
export default function robots(): MetadataRoute.Robots {
  const siteUrl = resolveProductionSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/academic", "/achievements", "/anggota", "/dump"],
        disallow: ["/api/", "/dump/admin", "/profil", "/akun"],
      },
    ],
    ...(siteUrl ? { sitemap: `${siteUrl}/sitemap.xml` } : {}),
  };
}
