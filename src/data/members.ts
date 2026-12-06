import type { FacultyCode } from "@/data/faculties";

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
    year: 2025,
    academicStatus: "Mahasiswa",
    roleType: "pj",
    name: "Nama PJ Angkatan 2025 (Contoh)",
    faculty: "STEI-K",
    major: "Teknik Informatika",
    quote: "Pastikan tidak ada teman satu angkatan yang tertinggal informasi.",
    bio: "Entri contoh untuk Penanggung Jawab (PJ) angkatan 2025. Ganti nama, kutipan, bio singkat, warna latar kustom, serta tambahkan foto potret di src/data/members.ts.",
    photoUrl: null,
    photoAlt: "Placeholder foto potret PJ angkatan 2025",
    bgColor: "#524352",
    bgImageUrl: "/images/hero-ikasatu.webp",
    profileUrl: null,
    profileLabel: "Profil",
    isExample: true,
  },
  {
    id: "contoh-anggota-2025-1",
    year: 2025,
    academicStatus: "Mahasiswa",
    roleType: "anggota",
    name: "Nama Anggota 2025 (Contoh)",
    faculty: "FTI",
    major: "Teknik Industri",
    quote: "Berbagi catatan kuliah biar satu angkatan ikut terbantu.",
    bio: "Entri contoh anggota biasa pada angkatan 2025. Warna latar dan gambar latar dapat dikustomisasi per anggota.",
    photoUrl: null,
    photoAlt: "Placeholder foto potret anggota angkatan 2025",
    bgColor: "#3F4C46",
    bgImageUrl: "/images/footer-ikasatu.webp",
    profileUrl: null,
    profileLabel: "Profil",
    isExample: true,
  },
  {
    id: "contoh-pj-2024",
    year: 2024,
    academicStatus: "Mahasiswa",
    roleType: "pj",
    name: "Nama PJ Angkatan 2024 (Contoh)",
    faculty: "SBM",
    major: "Manajemen",
    quote: "Jaga koneksi antarangkatan tetap hangat dan terbuka.",
    bio: "Entri contoh untuk Penanggung Jawab (PJ) angkatan 2024 pada direktori dan spotlight.",
    photoUrl: null,
    photoAlt: "Placeholder foto potret PJ angkatan 2024",
    bgColor: "#41485B",
    bgImageUrl: "/images/hero-ikasatu.webp",
    profileUrl: null,
    profileLabel: "Profil",
    isExample: true,
  },
  {
    id: "contoh-anggota-2024-1",
    year: 2024,
    academicStatus: "Alumni",
    roleType: "anggota",
    name: "Nama Alumni 2024 (Contoh)",
    faculty: "FTMD",
    major: "Teknik Mesin",
    quote: "Belajar pelan-pelan, asal konsisten dan saling bantu.",
    bio: "Entri contoh anggota berstatus Alumni untuk memperlihatkan pembedaan status Mahasiswa/Alumni dan peran PJ/Anggota Biasa.",
    photoUrl: null,
    photoAlt: "Placeholder foto potret alumni angkatan 2024",
    bgColor: "#56473D",
    bgImageUrl: "/images/footer-ikasatu.webp",
    profileUrl: null,
    profileLabel: "Profil",
    isExample: true,
  },
];
