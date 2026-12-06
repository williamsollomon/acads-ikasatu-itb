import type { DumpPhotoItem } from "@/lib/dump";

/**
 * Generator poster SVG lokal solid (tanpa gradient) sebagai placeholder editorial [Contoh]
 * ketika Supabase belum dihubungkan pada .env.local.
 */
function makeEditorialPosterSvg(opts: {
  bg: string;
  fg: string;
  accent: string;
  code: string;
  title: string;
  subtitle: string;
  width: number;
  height: number;
  variant: "arch" | "grid" | "frame" | "split" | "circle" | "columns";
}): string {
  const { bg, fg, accent, code, title, subtitle, width, height, variant } = opts;

  let artwork = "";
  if (variant === "arch") {
    artwork = `
      <rect x="${Math.round(width * 0.16)}" y="${Math.round(height * 0.18)}" width="${Math.round(width * 0.68)}" height="${Math.round(height * 0.56)}" rx="${Math.round(width * 0.34)}" fill="${accent}" opacity="0.22"/>
      <line x1="${Math.round(width * 0.5)}" y1="${Math.round(height * 0.14)}" x2="${Math.round(width * 0.5)}" y2="${Math.round(height * 0.78)}" stroke="${fg}" stroke-width="1" opacity="0.35"/>
      <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.44)}" r="${Math.round(width * 0.12)}" fill="none" stroke="${fg}" stroke-width="1.5"/>
    `;
  } else if (variant === "grid") {
    artwork = `
      <rect x="${Math.round(width * 0.14)}" y="${Math.round(height * 0.16)}" width="${Math.round(width * 0.72)}" height="${Math.round(height * 0.52)}" fill="none" stroke="${fg}" stroke-width="1" opacity="0.4"/>
      <line x1="${Math.round(width * 0.38)}" y1="${Math.round(height * 0.16)}" x2="${Math.round(width * 0.38)}" y2="${Math.round(height * 0.68)}" stroke="${fg}" stroke-width="1" opacity="0.25"/>
      <line x1="${Math.round(width * 0.62)}" y1="${Math.round(height * 0.16)}" x2="${Math.round(width * 0.62)}" y2="${Math.round(height * 0.68)}" stroke="${fg}" stroke-width="1" opacity="0.25"/>
      <rect x="${Math.round(width * 0.41)}" y="${Math.round(height * 0.28)}" width="${Math.round(width * 0.18)}" height="${Math.round(height * 0.24)}" fill="${accent}" opacity="0.9"/>
    `;
  } else if (variant === "frame") {
    artwork = `
      <rect x="${Math.round(width * 0.12)}" y="${Math.round(height * 0.14)}" width="${Math.round(width * 0.76)}" height="${Math.round(height * 0.58)}" fill="${accent}" opacity="0.16"/>
      <rect x="${Math.round(width * 0.24)}" y="${Math.round(height * 0.24)}" width="${Math.round(width * 0.52)}" height="${Math.round(height * 0.38)}" fill="none" stroke="${fg}" stroke-width="1.5"/>
      <circle cx="${Math.round(width * 0.34)}" cy="${Math.round(height * 0.34)}" r="7" fill="${fg}"/>
    `;
  } else if (variant === "split") {
    artwork = `
      <rect x="0" y="0" width="${Math.round(width * 0.48)}" height="${height}" fill="${accent}" opacity="0.18"/>
      <line x1="${Math.round(width * 0.48)}" y1="24" x2="${Math.round(width * 0.48)}" y2="${height - 24}" stroke="${fg}" stroke-width="1" opacity="0.35"/>
      <rect x="${Math.round(width * 0.56)}" y="${Math.round(height * 0.22)}" width="${Math.round(width * 0.32)}" height="${Math.round(height * 0.34)}" fill="${fg}" opacity="0.9"/>
    `;
  } else if (variant === "circle") {
    artwork = `
      <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.43)}" r="${Math.round(Math.min(width, height) * 0.27)}" fill="${accent}" opacity="0.88"/>
      <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.43)}" r="${Math.round(Math.min(width, height) * 0.16)}" fill="none" stroke="${bg}" stroke-width="1.4"/>
    `;
  } else {
    artwork = `
      <rect x="${Math.round(width * 0.14)}" y="${Math.round(height * 0.2)}" width="${Math.round(width * 0.18)}" height="${Math.round(height * 0.46)}" fill="${fg}" opacity="0.9"/>
      <rect x="${Math.round(width * 0.41)}" y="${Math.round(height * 0.14)}" width="${Math.round(width * 0.18)}" height="${Math.round(height * 0.52)}" fill="${accent}" opacity="0.85"/>
      <rect x="${Math.round(width * 0.68)}" y="${Math.round(height * 0.26)}" width="${Math.round(width * 0.18)}" height="${Math.round(height * 0.4)}" fill="${fg}" opacity="0.22"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="${bg}"/>
    ${artwork}
    <text x="24" y="34" font-family="ui-monospace, SFMono-Regular, monospace" font-size="11" letter-spacing="2" fill="${fg}" opacity="0.65">${code}</text>
    <text x="24" y="${height - 44}" font-family="Georgia, serif" font-size="22" fill="${fg}">${title}</text>
    <text x="24" y="${height - 22}" font-family="system-ui, -apple-system, sans-serif" font-size="11" letter-spacing="0.5" fill="${fg}" opacity="0.72">${subtitle}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Daftar foto [Contoh] lokal agar pengalaman Infinite Canvas tetap interaktif
 * sebelum kredensial Supabase diisi di .env.local.
 */
export const DUMP_SAMPLE_PHOTOS: DumpPhotoItem[] = [
  {
    id: "sample-01",
    imageUrl: "/images/hero-ikasatu.webp",
    thumbUrl: "/images/hero-ikasatu.webp",
    caption: "[Contoh] Arsip dokumentasi bersama anggota Ikasatu di Ganesha.",
    width: 1200,
    height: 820,
    createdAt: "2026-12-05T10:00:00.000Z",
    isSample: true,
    tag: "GANESHA",
  },
  {
    id: "sample-02",
    imageUrl: makeEditorialPosterSvg({
      bg: "#171614",
      fg: "#F5F2EB",
      accent: "#C96442",
      code: "ARC / 02",
      title: "TPB SENJA",
      subtitle: "CONTOH KARTU POTRET",
      width: 480,
      height: 620,
      variant: "arch",
    }),
    thumbUrl: makeEditorialPosterSvg({
      bg: "#171614",
      fg: "#F5F2EB",
      accent: "#C96442",
      code: "ARC / 02",
      title: "TPB SENJA",
      subtitle: "CONTOH KARTU POTRET",
      width: 480,
      height: 620,
      variant: "arch",
    }),
    caption: "[Contoh] Suasana belajar bareng menjelang UTS semester ganjil.",
    width: 480,
    height: 620,
    createdAt: "2026-11-28T09:00:00.000Z",
    isSample: true,
    tag: "BELAJAR",
  },
  {
    id: "sample-03",
    imageUrl: makeEditorialPosterSvg({
      bg: "#EAE6DD",
      fg: "#1A1917",
      accent: "#171614",
      code: "ARC / 03",
      title: "LABTEK V",
      subtitle: "CONTOH KARTU PERSEGI",
      width: 540,
      height: 540,
      variant: "grid",
    }),
    thumbUrl: makeEditorialPosterSvg({
      bg: "#EAE6DD",
      fg: "#1A1917",
      accent: "#171614",
      code: "ARC / 03",
      title: "LABTEK V",
      subtitle: "CONTOH KARTU PERSEGI",
      width: 540,
      height: 540,
      variant: "grid",
    }),
    caption: "[Contoh] Catatan papan tulis & dokumentasi praktikum.",
    width: 540,
    height: 540,
    createdAt: "2026-11-19T14:30:00.000Z",
    isSample: true,
    tag: "PRAKTIKUM",
  },
  {
    id: "sample-04",
    imageUrl: "/images/footer-ikasatu.webp",
    thumbUrl: "/images/footer-ikasatu.webp",
    caption: "[Contoh] Momen kebersamaan lintas angkatan Ikasatu ITB.",
    width: 1200,
    height: 860,
    createdAt: "2026-11-12T16:15:00.000Z",
    isSample: true,
    tag: "ANGKATAN",
  },
  {
    id: "sample-05",
    imageUrl: makeEditorialPosterSvg({
      bg: "#232321",
      fg: "#F4F2EC",
      accent: "#9C988F",
      code: "ARC / 05",
      title: "PERPUS ITB",
      subtitle: "CONTOH KARTU POTRET",
      width: 460,
      height: 600,
      variant: "frame",
    }),
    thumbUrl: makeEditorialPosterSvg({
      bg: "#232321",
      fg: "#F4F2EC",
      accent: "#9C988F",
      code: "ARC / 05",
      title: "PERPUS ITB",
      subtitle: "CONTOH KARTU POTRET",
      width: 460,
      height: 600,
      variant: "frame",
    }),
    caption: "[Contoh] Sesi diskusi tugas besar dan referensi kuliah.",
    width: 460,
    height: 600,
    createdAt: "2026-10-30T11:20:00.000Z",
    isSample: true,
    tag: "ARSIP",
  },
  {
    id: "sample-06",
    imageUrl: makeEditorialPosterSvg({
      bg: "#EFECE4",
      fg: "#181715",
      accent: "#0358F7",
      code: "ARC / 06",
      title: "JATINANGOR",
      subtitle: "CONTOH KARTU LANSKAP",
      width: 640,
      height: 460,
      variant: "split",
    }),
    thumbUrl: makeEditorialPosterSvg({
      bg: "#EFECE4",
      fg: "#181715",
      accent: "#0358F7",
      code: "ARC / 06",
      title: "JATINANGOR",
      subtitle: "CONTOH KARTU LANSKAP",
      width: 640,
      height: 460,
      variant: "split",
    }),
    caption: "[Contoh] Foto kegiatan awal semester mahasiswa baru.",
    width: 640,
    height: 460,
    createdAt: "2026-10-18T08:45:00.000Z",
    isSample: true,
    tag: "KAMPUS",
  },
  {
    id: "sample-07",
    imageUrl: makeEditorialPosterSvg({
      bg: "#121211",
      fg: "#F5F2EB",
      accent: "#E5DFD2",
      code: "ARC / 07",
      title: "IKASATU",
      subtitle: "CONTOH KARTU PERSEGI",
      width: 520,
      height: 520,
      variant: "circle",
    }),
    thumbUrl: makeEditorialPosterSvg({
      bg: "#121211",
      fg: "#F5F2EB",
      accent: "#E5DFD2",
      code: "ARC / 07",
      title: "IKASATU",
      subtitle: "CONTOH KARTU PERSEGI",
      width: 520,
      height: 520,
      variant: "circle",
    }),
    caption: "[Contoh] Kumpul santai akhir pekan sesama anggota IKASATU ITB Angkatan 2026.",
    width: 520,
    height: 520,
    createdAt: "2026-10-04T13:10:00.000Z",
    isSample: true,
    tag: "KOMUNITAS",
  },
  {
    id: "sample-08",
    imageUrl: makeEditorialPosterSvg({
      bg: "#E6E2D8",
      fg: "#171614",
      accent: "#3F3D38",
      code: "ARC / 08",
      title: "STUDIO 08",
      subtitle: "CONTOH KARTU POTRET",
      width: 470,
      height: 610,
      variant: "columns",
    }),
    thumbUrl: makeEditorialPosterSvg({
      bg: "#E6E2D8",
      fg: "#171614",
      accent: "#3F3D38",
      code: "ARC / 08",
      title: "STUDIO 08",
      subtitle: "CONTOH KARTU POTRET",
      width: 470,
      height: 610,
      variant: "columns",
    }),
    caption: "[Contoh] Sketsa, maket, dan hasil eksperimen studio.",
    width: 470,
    height: 610,
    createdAt: "2026-09-21T15:00:00.000Z",
    isSample: true,
    tag: "KARYA",
  },
  {
    id: "sample-09",
    imageUrl: makeEditorialPosterSvg({
      bg: "#2A2825",
      fg: "#F6F3EC",
      accent: "#C96442",
      code: "ARC / 09",
      title: "AULA BARAT",
      subtitle: "CONTOH KARTU LANSKAP",
      width: 620,
      height: 450,
      variant: "frame",
    }),
    thumbUrl: makeEditorialPosterSvg({
      bg: "#2A2825",
      fg: "#F6F3EC",
      accent: "#C96442",
      code: "ARC / 09",
      title: "AULA BARAT",
      subtitle: "CONTOH KARTU LANSKAP",
      width: 620,
      height: 450,
      variant: "frame",
    }),
    caption: "[Contoh] Potret arsitektur kampus saat sore hari.",
    width: 620,
    height: 450,
    createdAt: "2026-09-10T17:00:00.000Z",
    isSample: true,
    tag: "ARSITEKTUR",
  },
  {
    id: "sample-10",
    imageUrl: makeEditorialPosterSvg({
      bg: "#F0EDE5",
      fg: "#171614",
      accent: "#171614",
      code: "ARC / 10",
      title: "WISUDA",
      subtitle: "CONTOH KARTU POTRET",
      width: 480,
      height: 590,
      variant: "arch",
    }),
    thumbUrl: makeEditorialPosterSvg({
      bg: "#F0EDE5",
      fg: "#171614",
      accent: "#171614",
      code: "ARC / 10",
      title: "WISUDA",
      subtitle: "CONTOH KARTU POTRET",
      width: 480,
      height: 590,
      variant: "arch",
    }),
    caption: "[Contoh] Perayaan kelulusan senior Ikasatu di ITB.",
    width: 480,
    height: 590,
    createdAt: "2026-08-29T10:30:00.000Z",
    isSample: true,
    tag: "WISUDA",
  },
];
