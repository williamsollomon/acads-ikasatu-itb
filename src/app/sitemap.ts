import type { MetadataRoute } from "next";
import { resolveProductionSiteUrl } from "@/lib/siteUrl";

/**
 * Daftar URL publik utama untuk sitemap mesin pencari.
 * Di produksi, otomatis memakai `NEXT_PUBLIC_SITE_URL` / `VERCEL_PROJECT_PRODUCTION_URL`.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = resolveProductionSiteUrl() || "http://localhost:3000";

  const routes = ["/academic", "/achievements", "/anggota", "/dump"];
  const lastModified = new Date();

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified,
    changeFrequency: "weekly",
    priority: route === "/academic" ? 1 : 0.8,
  }));
}
