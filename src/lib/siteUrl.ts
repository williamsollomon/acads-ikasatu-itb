/**
 * Menentukan URL utama website untuk metadata canonical, Open Graph, robots.txt,
 * dan sitemap.xml berdasarkan environment variable Vercel / server.
 */
export function resolveProductionSiteUrl(): string | undefined {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    const withProtocol = vercelProd.startsWith("http")
      ? vercelProd
      : `https://${vercelProd}`;
    return withProtocol.replace(/\/+$/, "");
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    const withProtocol = vercelPreview.startsWith("http")
      ? vercelPreview
      : `https://${vercelPreview}`;
    return withProtocol.replace(/\/+$/, "");
  }

  return undefined;
}
