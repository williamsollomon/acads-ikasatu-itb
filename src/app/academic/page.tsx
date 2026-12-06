import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { HeroPreviewWindow } from "@/components/academic/HeroPreviewWindow";
import { AcademicWorkspace } from "@/components/academic/AcademicWorkspace";
import { GpaCalculatorSection } from "@/components/academic/GpaCalculatorSection";

export const metadata: Metadata = {
  title: "Academic",
  description:
    "Arsip materi kuliah per fakultas, informasi program studi ITB, dan kalkulator IP semester serta IPK untuk anggota Ikasatu ITB.",
  openGraph: {
    title: "Academic | Acads Ikasatu ITB",
    description:
      "Arsip materi kuliah per fakultas, informasi program studi ITB, dan kalkulator IP semester serta IPK untuk anggota Ikasatu ITB.",
    type: "website",
    locale: "id_ID",
    images: [
      {
        url: siteConfig.media.heroPhoto,
        alt: siteConfig.media.heroPhotoAlt,
      },
    ],
  },
};

export default function AcademicPage() {
  return (
    <div id="top">
      {/* =====================================================================
          HERO SECTION: FOTO GRUP CAM WILLIAM + GLOWING BLUE ALA GEMINI UI
         ===================================================================== */}
      <section className="relative isolate pt-28 sm:pt-40 pb-20 sm:pb-28 overflow-hidden">
        {/* Background Foto Grup + Lapisan Putih Lembut Solid */}
        <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={siteConfig.media.heroPhoto}
            alt=""
            className="h-full w-full object-cover object-center opacity-[0.14]"
          />
          <div className="absolute inset-0 bg-canvas/75 backdrop-blur-[2px]" />
        </div>

        {/* Aura Glowing Blue ala Gemini UI (warna solid + blur lembut) */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div className="absolute -top-16 left-[4%] h-[320px] w-[320px] sm:h-[460px] sm:w-[460px] rounded-full bg-[#4285F4]/22 blur-[110px]" />
          <div className="absolute top-10 right-[4%] h-[300px] w-[300px] sm:h-[440px] sm:w-[440px] rounded-full bg-[#0358f7]/18 blur-[120px]" />
          <div className="absolute top-32 left-1/2 -translate-x-1/2 h-[240px] w-[340px] sm:h-[340px] sm:w-[680px] rounded-full bg-[#7CC4FF]/30 blur-[115px]" />
        </div>

        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 relative z-10">
          {/* Editorial Hero Copy */}
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-hairline mb-8 shadow-subtle">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={siteConfig.media.itbLogo}
                alt={siteConfig.media.itbLogoAlt}
                width={18}
                height={18}
                className="h-[18px] w-[18px] object-contain"
              />
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Ikasatu ITB &bull; Academic Library
              </span>
            </div>

            <h1 className="hero-display uppercase text-ink mb-6">
              {siteConfig.name}
            </h1>

            <p className="text-[17px] sm:text-[18px] leading-[1.6] text-ink/75 max-w-xl mx-auto mb-10 font-normal">
              Arsip materi perkuliahan, informasi jurusan, dan kalkulator IPK untuk anggota Ikatan
              Alumni Santo Thomas 1 di Institut Teknologi Bandung.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="#library"
                className="pressable w-full sm:w-auto bg-ink text-white text-sm font-medium px-7 py-3.5 rounded-full hover:bg-neutral-800"
              >
                Buka Pustaka
              </a>
              <a
                href="#kalkulator"
                className="pressable w-full sm:w-auto bg-white/85 backdrop-blur-md text-ink border border-hairline text-sm font-medium px-7 py-3.5 rounded-full hover:border-neutral-300"
              >
                Kalkulator IPK
              </a>
            </div>
          </div>

          {/* Floating macOS Interactive Window */}
          <HeroPreviewWindow />
        </div>
      </section>

      {/* =====================================================================
          01 PUSTAKA FOLDER MELAYANG & 02 INFO FAKULTAS (TAHAP 2)
         ===================================================================== */}
      <AcademicWorkspace />

      {/* =====================================================================
          03 KALKULATOR IPK (TAHAP 3)
         ===================================================================== */}
      <GpaCalculatorSection />
    </div>
  );
}
