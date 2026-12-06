/**
 * =============================================================================
 * PANDUAN ADMIN — DIREKTORI ANGGOTA ANGKATAN 2026 (src/data/members.ts)
 * =============================================================================
 * - Seluruh entri dikhususkan untuk Angkatan 2026.
 * - Hapus/ganti entri bertanda `isExample: true` setelah data anggota asli siap
 *   atau kelola langsung setelah login Admin melalui halaman /profil.
 * - Kontak `instagram` dan `lineId` bersifat opsional bagi tiap anggota.
 * =============================================================================
 */

import type { FacultyCode } from "@/data/faculties";
import type { AccessTag, AccountRole } from "@/lib/auth";

export type MemberRoleType = "pj" | "anggota";

export interface MemberItem {
  id: string;
  /** Tahun angkatan masuk ITB (khusus Angkatan 2026) */
  year: number;
  /** Peran di angkatan: "pj" (Penanggung Jawab) atau "anggota" (Anggota Biasa) */
  roleType: MemberRoleType;
  /** Role akun sistem: "admin" atau "anggota" */
  accountRole?: AccountRole;
  /** Email akun terkait (opsional) */
  email?: string;
  /** Nama lengkap anggota */
  name: string;
  /** Fakultas/Sekolah di ITB */
  faculty: FacultyCode;
  /** Program studi / jurusan */
  major: string;
  /** Kutipan singkat atau motto pribadi */
  quote: string;
  /** Profil singkat atau cerita perkenalan */
  bio: string;
  /** Path foto potret di public/images/anggota/... atau null jika belum tersedia */
  photoUrl: string | null;
  photoAlt?: string;
  /**
   * Warna latar belakang kustom per anggota (hex solid, tanpa gradient).
   * Contoh bernuansa klasik: "#524352" (plum), "#3F4C46" (sage), "#41485B" (slate), "#56473D" (sepia).
   */
  bgColor?: string;
  /**
   * Gambar latar belakang kustom per anggota (tampil agak transparan di belakang spotlight).
   * Jika dikosongkan, otomatis memakai photoUrl (bila ada).
   */
  bgImageUrl?: string | null;
  /** Tautan profil eksternal (mis. Portofolio/LinkedIn), atau null jika belum diisi */
  profileUrl: string | null;
  profileLabel?: string;
  /** Kontak Instagram opsional (username tanpa @), atau null */
  instagram?: string | null;
  /** Kontak ID LINE opsional, atau null */
  lineId?: string | null;
  /** Jenis Tag 1: Tag Biasa hanya tampilan (slug dari katalog, mis. "si-imut", "pelawak") */
  cosmeticTags?: string[];
  /** Jenis Tag 2: Tag Akses Fakultas/Prodi (memberi izin edit pustaka & pengenalan prodi terkait) */
  accessTags?: AccessTag[];
  /** Tandai true hanya untuk entri contoh agar mudah dikenali dan diganti pengurus */
  isExample?: boolean;
}

/**
 * Daftar anggota Ikasatu ITB Angkatan 2026.
 *
 * Cara mengisi:
 * 1. Hapus entri bertanda `isExample: true` jika data anggota asli sudah siap.
 * 2. Isi `roleType` ("pj" / "anggota"), `faculty`, dan `major`.
 * 3. Atur `bgColor` (warna solid) dan `bgImageUrl` agar latar spotlight tiap orang unik.
 */
export const members: MemberItem[] = [
  {
    id: "contoh-pj-2026-1",
    year: 2026,
    roleType: "pj",
    accountRole: "anggota",
    name: "Nama PJ STEI-K (Contoh)",
    faculty: "STEI-K",
    major: "Teknik Informatika",
    quote: "Pastikan tidak ada teman satu angkatan yang tertinggal informasi.",
    bio: "Entri contoh untuk Penanggung Jawab (PJ) angkatan 2026. Ganti nama, kutipan, bio singkat, warna latar kustom, serta tambahkan foto potret di src/data/members.ts atau menu Profil.",
    photoUrl: null,
    photoAlt: "Placeholder foto potret PJ STEI-K",
    bgColor: "#524352",
    bgImageUrl: "/images/hero-ikasatu.webp",
    profileUrl: null,
    profileLabel: "Profil",
    instagram: null,
    lineId: null,
    cosmeticTags: ["ambiezz-abiezz", "pelawak"],
    accessTags: [{ faculty: "STEI-K", major: "Teknik Informatika" }],
    isExample: true,
  },
  {
    id: "contoh-anggota-2026-1",
    year: 2026,
    roleType: "anggota",
    accountRole: "anggota",
    name: "Nama Anggota FTI (Contoh)",
    faculty: "FTI",
    major: "Teknik Industri",
    quote: "Berbagi catatan kuliah biar satu angkatan ikut terbantu.",
    bio: "Entri contoh anggota biasa angkatan 2026. Warna latar dan gambar latar dapat dikustomisasi per anggota.",
    photoUrl: null,
    photoAlt: "Placeholder foto potret anggota FTI",
    bgColor: "#3F4C46",
    bgImageUrl: "/images/footer-ikasatu.webp",
    profileUrl: null,
    profileLabel: "Profil",
    instagram: null,
    lineId: null,
    cosmeticTags: ["si-imut"],
    accessTags: [{ faculty: "FTI", major: "Teknik Industri" }],
    isExample: true,
  },
  {
    id: "contoh-pj-2026-2",
    year: 2026,
    roleType: "pj",
    accountRole: "admin",
    name: "Nama PJ SBM (Contoh)",
    faculty: "SBM",
    major: "Manajemen",
    quote: "Jaga koneksi satu angkatan tetap hangat dan terbuka.",
    bio: "Entri contoh untuk Penanggung Jawab (PJ) sekaligus Admin pada angkatan 2026.",
    photoUrl: null,
    photoAlt: "Placeholder foto potret PJ SBM",
    bgColor: "#41485B",
    bgImageUrl: "/images/hero-ikasatu.webp",
    profileUrl: null,
    profileLabel: "Profil",
    instagram: null,
    lineId: null,
    cosmeticTags: ["bossy"],
    accessTags: [{ faculty: "SBM", major: "Manajemen" }],
    isExample: true,
  },
  {
    id: "contoh-anggota-2026-2",
    year: 2026,
    roleType: "anggota",
    accountRole: "anggota",
    name: "Nama Anggota FTMD (Contoh)",
    faculty: "FTMD",
    major: "Teknik Mesin",
    quote: "Belajar pelan-pelan, asal konsisten dan saling bantu.",
    bio: "Entri contoh anggota biasa pada angkatan 2026 dengan kombinasi tag tampilan & tag akses prodi.",
    photoUrl: null,
    photoAlt: "Placeholder foto potret anggota FTMD",
    bgColor: "#56473D",
    bgImageUrl: "/images/footer-ikasatu.webp",
    profileUrl: null,
    profileLabel: "Profil",
    instagram: null,
    lineId: null,
    cosmeticTags: ["pelawak"],
    accessTags: [{ faculty: "FTMD", major: "Teknik Mesin" }],
    isExample: true,
  },
];
