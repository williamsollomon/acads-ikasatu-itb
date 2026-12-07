/**
 * =============================================================================
 * ROOT LAYOUT GLOBAL (src/app/layout.tsx)
 * =============================================================================
 * Mengatur metadata SEO/Open Graph global, Google Fonts dasar (Inter & JetBrains
 * Mono), penyedia sesi akun (`AuthProvider`), pop-up kontak WA (`ContactModalProvider`),
 * serta kerangka Navbar dan Footer di seluruh halaman.
 * =============================================================================
 */

import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ContactModalProvider } from "@/components/layout/ContactModal";
import { SiteMediaProvider } from "@/components/layout/SiteMediaProvider";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { siteConfig } from "@/data/site";
import { resolveProductionSiteUrl } from "@/lib/siteUrl";

const inter = Inter({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

function resolveMetadataBase(): URL | undefined {
  const raw = resolveProductionSiteUrl();
  if (!raw) return undefined;
  try {
    return new URL(raw);
  } catch {
    return undefined;
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "Acads Ikasatu ITB",
    "Ikasatu",
    "ITB",
    "Arsip materi kuliah",
    "Kalkulator IPK ITB",
  ],
  openGraph: {
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    siteName: siteConfig.name,
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: siteConfig.media.heroPhoto,
        alt: siteConfig.media.heroPhotoAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: [siteConfig.media.heroPhoto],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="flex min-h-screen flex-col bg-canvas text-ink font-sans">
        <AuthProvider>
          <SiteMediaProvider>
            <ContactModalProvider>
              <a
                href="#konten-utama"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-surface"
              >
                Lewati ke konten utama
              </a>
              <Navbar />
              <main id="konten-utama" className="flex-1">
                {children}
              </main>
              <Footer />
            </ContactModalProvider>
          </SiteMediaProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
