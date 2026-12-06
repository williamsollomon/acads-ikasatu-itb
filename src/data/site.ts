/**
 * =============================================================================
 * PANDUAN ADMIN — KONFIGURASI UTAMA WEBSITE (src/data/site.ts)
 * =============================================================================
 * - Ubah `name`, `tagline`, atau `description` bila identitas website berubah.
 * - Ubah `media` jika mengganti foto hero/footer di folder `public/images/`.
 * - Ganti tautan placeholder email & media sosial pada `contacts` sebelum
 *   rilis publik resmi. Nomor CP "Hubungi Kami" diatur di `src/lib/siteContacts.ts`
 *   atau langsung melalui tombol "Edit Nomor CP (Admin)" di website.
 * =============================================================================
 */

export interface NavItem {
  label: string;
  href: string;
}

export interface PlaceholderLink {
  label: string;
  href: string;
  note: string;
  isPlaceholder: boolean;
}

/**
 * Konfigurasi terpusat Acads Ikasatu ITB.
 * Seluruh teks identitas, foto latar belakang, dan placeholder tautan dikumpulkan di file ini
 * agar pengurus angkatan berikutnya cukup mengubah satu tempat.
 */
export const siteConfig = {
  name: "Acads Ikasatu ITB",
  shortName: "ACADS",
  tagline: "IKASATU ITB, Solid",
  organization: "Ikatan Alumni Santo Thomas 1 (Ikasatu) ITB",
  description:
    "Arsip materi kuliah, informasi fakultas dan program studi, kalkulator IPK, serta ruang dokumentasi anggota Ikasatu di Institut Teknologi Bandung.",
  navigation: [
    { label: "Academic", href: "/academic" },
    { label: "Achievements", href: "/achievements" },
    { label: "Anggota", href: "/anggota" },
    { label: "Dump", href: "/dump" },
  ] satisfies NavItem[],
  footerNavigation: [
    { label: "Academic", href: "/academic" },
    { label: "Achievements", href: "/achievements" },
    { label: "Anggota", href: "/anggota" },
    { label: "Dump", href: "/dump" },
  ] satisfies NavItem[],
  media: {
    itbLogo: "/images/logo-itb.png",
    itbLogoAlt: "Logo Institut Teknologi Bandung",
    heroPhoto: "/images/hero-ikasatu.webp",
    heroPhotoAlt: "Foto kebersamaan anggota Ikasatu ITB",
    footerPhoto: "/images/footer-ikasatu.webp",
    footerPhotoAlt: "Foto kumpul bersama anggota Ikasatu ITB",
  },
  // TODO: Ganti nilai placeholder di bawah dengan tautan resmi pengurus Ikasatu ITB
  contactUs: {
    label: "Hubungi Kami",
    href: "#placeholder-hubungi-kami",
    isPlaceholder: true,
    placeholderNote: "Placeholder — atur URL kontak resmi di src/data/site.ts",
  },
  contacts: {
    email: {
      label: "Email Pengurus (Placeholder)",
      value: "Placeholder — isi email resmi di src/data/site.ts",
      href: "#placeholder-email",
      isPlaceholder: true,
    },
    socials: [
      {
        label: "Instagram (Placeholder)",
        href: "#placeholder-instagram",
        note: "Belum diisi",
        isPlaceholder: true,
      },
      {
        label: "Komunitas / LINE (Placeholder)",
        href: "#placeholder-komunitas",
        note: "Belum diisi",
        isPlaceholder: true,
      },
    ] satisfies PlaceholderLink[],
  },
} as const;
