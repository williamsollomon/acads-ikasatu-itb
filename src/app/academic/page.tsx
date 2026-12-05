import { siteConfig } from "@/data/site";
import { HeroPreviewWindow } from "@/components/academic/HeroPreviewWindow";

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
                {siteConfig.tagline} &bull; Academic Library
              </span>
            </div>

            <h1 className="hero-display text-ink mb-6">
              {siteConfig.name}.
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
          NUMBERED EDITORIAL FEATURE FLOW (01 — 03)
         ===================================================================== */}
      <section className="border-t border-hairline py-20 sm:py-28">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-subtle block mb-3">
                Ruang Akademik
              </span>
              <h2 className="section-display text-ink">
                Tertata rapi untuk setiap angkatan.
              </h2>
            </div>
            <p className="text-[17px] sm:text-[18px] leading-[1.6] text-muted max-w-md">
              Tiga bagian utama yang dirancang ringan, jujur, dan mudah dilanjutkan oleh pengurus
              berikutnya.
            </p>
          </div>

          <div className="space-y-8">
            {/* 01 / PUSTAKA MATERI */}
            <article
              id="library"
              className="scroll-mt-24 bg-white border border-hairline rounded-[28px] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-5 space-y-4">
                <span className="font-mono text-xs tracking-widest text-subtle">
                  01 / PUSTAKA MATERI
                </span>
                <h3 className="text-2xl sm:text-3xl font-light tracking-[-0.025em] text-ink">
                  Folder melayang per mata kuliah dan semester.
                </h3>
                <p className="text-[16px] sm:text-[17px] leading-[1.6] text-muted">
                  Filter bertingkat untuk 13 fakultas/sekolah ITB, kartu kode &amp; SKS di mulut
                  folder, serta pencarian nama maupun kode mata kuliah.
                </p>
              </div>
              <div className="lg:col-span-7 bg-canvas border border-hairline rounded-2xl p-6 min-h-[160px] flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs font-mono text-subtle">
                  <span>STEI-K &bull; SEMESTER 1, 2 IF, 2 STI</span>
                  <span className="text-ink">TAHAP 2</span>
                </div>
                <p className="text-sm text-muted pt-6">
                  Rak folder melayang, animasi buka panel spring, filter fakultas tersimpan, dan
                  pencarian langsung akan hadir di area ini pada Tahap 2.
                </p>
              </div>
            </article>

            {/* 02 / FAKULTAS & JURUSAN */}
            <article
              id="fakultas"
              className="scroll-mt-24 bg-white border border-hairline rounded-[28px] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-5 space-y-4">
                <span className="font-mono text-xs tracking-widest text-subtle">
                  02 / FAKULTAS &amp; JURUSAN
                </span>
                <h3 className="text-2xl sm:text-3xl font-light tracking-[-0.025em] text-ink">
                  Informasi fakultas dan rujukan resmi ITB.
                </h3>
                <p className="text-[16px] sm:text-[17px] leading-[1.6] text-muted">
                  Ringkasan fakultas/sekolah, daftar program studi sarjana, dan tautan resmi menuju
                  laman itb.ac.id.
                </p>
              </div>
              <div className="lg:col-span-7 bg-canvas border border-hairline rounded-2xl p-6 min-h-[160px] flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs font-mono text-subtle">
                  <span>IF &bull; STI &bull; 13 FAKULTAS ITB</span>
                  <span className="text-ink">TAHAP 2</span>
                </div>
                <p className="text-sm text-muted pt-6">
                  Direktori fakultas dan program studi dengan tautan resmi terverifikasi akan
                  ditampilkan di area ini pada Tahap 2.
                </p>
              </div>
            </article>

            {/* 03 / KALKULATOR IPK */}
            <article
              id="kalkulator"
              className="scroll-mt-24 bg-white border border-hairline rounded-[28px] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-5 space-y-4">
                <span className="font-mono text-xs tracking-widest text-subtle">
                  03 / KALKULATOR IPK
                </span>
                <h3 className="text-2xl sm:text-3xl font-light tracking-[-0.025em] text-ink">
                  Simulasi IP semester dan IPK kumulatif.
                </h3>
                <p className="text-[16px] sm:text-[17px] leading-[1.6] text-muted">
                  Terisi otomatis untuk jalur TPB, Semester 2 IF, dan Semester 2 STI, dengan
                  penyimpanan lokal langsung di peramban.
                </p>
              </div>
              <div className="lg:col-span-7 bg-canvas border border-hairline rounded-2xl p-6 min-h-[160px] flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs font-mono text-subtle">
                  <span>A=4.0 &bull; AB=3.5 &bull; LOCALSTORAGE</span>
                  <span className="text-ink">TAHAP 3</span>
                </div>
                <p className="text-sm text-muted pt-6">
                  Tabel kalkulator interaktif beserta pengujian unit perhitungan murni akan
                  dipasang di area ini pada Tahap 3.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
