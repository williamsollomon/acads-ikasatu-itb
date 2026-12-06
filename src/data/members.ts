import type { FacultyCode } from "@/data/faculties";
import type { AccessTag, AccountRole } from "@/lib/auth";

export type MemberRoleType = "pj" | "anggota";
export type MemberAcademicStatus = "Mahasiswa" | "Alumni";

export interface MemberItem {
  id: string;
  /** Tahun angkatan masuk ITB (otomatis dikelompokkan dari terbaru ke terlama) */
  year: number;
  /** Status akademik: "Mahasiswa" atau "Alumni" */
  academicStatus: MemberAcademicStatus;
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
  /** Tautan profil eksternal (mis. LinkedIn/Instagram/Portofolio), atau null jika belum diisi */
  profileUrl: string | null;
  profileLabel?: string;
  /** Jenis Tag 1: Tag Biasa hanya tampilan (slug dari katalog, mis. "si-imut", "pelawak") */
  cosmeticTags?: string[];
  /** Jenis Tag 2: Tag Akses Fakultas/Prodi (memberi izin edit pustaka & pengenalan prodi terkait) */
  accessTags?: AccessTag[];
  /** Tandai true hanya untuk entri contoh agar mudah dikenali dan diganti pengurus */
  isExample?: boolean;
}

/**
 * Daftar anggota Ikasatu ITB.
 *
 * Cara mengisi:
 * 1. Hapus entri bertanda `isExample: true` jika data anggota asli sudah siap.
 * 2. Isi `academicStatus` ("Mahasiswa" / "Alumni") dan `roleType` ("pj" / "anggota").
 * 3. Atur `bgColor` (warna solid) dan `bgImageUrl` agar latar spotlight tiap orang unik.
 */
export const members: MemberItem[] = [
  {
    id: "contoh-pj-2025",
    year: 2026,
    academicStatus: "Mahasiswa",
    roleType: "pj",
    accountRole: "anggota",
    name: "Nama PJ STEI-K (Contoh)",
    faculty: "STEI-K",
    major: "Teknik Informatika",
    quote: "Pastikan tidak ada teman satu angkatan yang tertinggal informasi.",
    bio: "Entri contoh untuk Penanggung Jawab (PJ) angkatan 2026. Ganti nama, kutipan, bio singkat, warna latar kustom, serta tambahkan foto potret di src/data/members.ts atau menu Akun.",
    photoUrl: null,
    photoAlt: "Placeholder foto potret PJ STEI-K",
    bgColor: "#524352",
    bgImageUrl: "/images/hero-ikasatu.webp",
    profileUrl: null,
    profileLabel: "Profil",
    cosmeticTags: ["ambiezz-abiezz", "pelawak"],
    accessTags: [{ faculty: "STEI-K", major: "Teknik Informatika" }],
    isExample: true,
  },
  {
    id: "contoh-anggota-2025-1",
    year: 2026,
    academicStatus: "Mahasiswa",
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
    cosmeticTags: ["si-imut"],
    accessTags: [{ faculty: "FTI", major: "Teknik Industri" }],
    isExample: true,
  },
  {
    id: "contoh-pj-2024",
    year: 2026,
    academicStatus: "Mahasiswa",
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
    cosmeticTags: ["bossy"],
    accessTags: [{ faculty: "SBM", major: "Manajemen" }],
    isExample: true,
  },
  {
    id: "contoh-anggota-2024-1",
    year: 2026,
    academicStatus: "Mahasiswa",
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
    cosmeticTags: ["pelawak"],
    accessTags: [{ faculty: "FTMD", major: "Teknik Mesin" }],
    isExample: true,
  },
];
