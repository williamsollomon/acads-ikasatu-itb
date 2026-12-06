/**
 * =============================================================================
 * PANDUAN ADMIN — DATA FAKULTAS & PROGRAM STUDI ITB (src/data/faculties.ts)
 * =============================================================================
 * - `faculties`: data tampilan pada seksi "02 / Fakultas & Jurusan" (/academic).
 *   Isi hanya dari sumber terverifikasi resmi itb.ac.id.
 * - `FACULTY_PROGRAM_OPTIONS`: daftar opsi prodi resmi untuk dropdown di /login,
 *   /profil, dan panel Admin.
 * =============================================================================
 */

export interface StudyProgram {
  name: string;
  officialUrl: string;
}

export interface FacultyInfo {
  code: FacultyCode;
  fullName: string;
  description: string | null;
  programs: StudyProgram[];
  officialUrl: string | null;
  hasCourseMaterials: boolean;
}

export const FACULTY_CODES = [
  "FMIPA",
  "SITH",
  "SF",
  "FITB",
  "FTTM",
  "FTI",
  "FTMD",
  "FTSL",
  "STEI-K",
  "STEI-R",
  "SAPPK",
  "FSRD",
  "SBM",
] as const;

export type FacultyCode = (typeof FACULTY_CODES)[number];

/**
 * Data fakultas & sekolah di Institut Teknologi Bandung.
 * Hanya data yang sudah diverifikasi yang diisi; fakultas lain sengaja dibiarkan kosong
 * agar pengurus angkatan berikutnya dapat melengkapinya dari sumber resmi ITB tanpa karangan.
 */
export const faculties: FacultyInfo[] = [
  {
    code: "FMIPA",
    fullName: "Fakultas Matematika dan Ilmu Pengetahuan Alam",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "SITH",
    fullName: "Sekolah Ilmu dan Teknologi Hayati",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "SF",
    fullName: "Sekolah Farmasi",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "FITB",
    fullName: "Fakultas Ilmu dan Teknologi Kebumian",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "FTTM",
    fullName: "Fakultas Teknik Pertambangan dan Perminyakan",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "FTI",
    fullName: "Fakultas Teknologi Industri",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "FTMD",
    fullName: "Fakultas Teknik Mesin dan Dirgantara",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "FTSL",
    fullName: "Fakultas Teknik Sipil dan Lingkungan",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "STEI-K",
    fullName: "Sekolah Teknik Elektro dan Informatika — Komputasi",
    description:
      "Jalur komputasi di bawah Sekolah Teknik Elektro dan Informatika ITB yang menaungi bidang ilmu komputer, rekayasa perangkat lunak, serta sistem dan teknologi informasi.",
    programs: [
      {
        name: "Teknik Informatika",
        officialUrl: "https://itb.ac.id/program-studi-sarjana-informatika",
      },
      {
        name: "Sistem dan Teknologi Informasi",
        officialUrl:
          "https://itb.ac.id/program-studi-sarjana-sistem-dan-teknologi-informasi",
      },
    ],
    officialUrl: "https://itb.ac.id/program-studi-sarjana-informatika",
    hasCourseMaterials: true,
  },
  {
    code: "STEI-R",
    fullName: "Sekolah Teknik Elektro dan Informatika — Rekayasa",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "SAPPK",
    fullName: "Sekolah Arsitektur, Perencanaan dan Pengembangan Kebijakan",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "FSRD",
    fullName: "Fakultas Seni Rupa dan Desain",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
  {
    code: "SBM",
    fullName: "Sekolah Bisnis dan Manajemen",
    description: null,
    programs: [],
    officialUrl: null,
    hasCourseMaterials: false,
  },
];

export const TPB_MAJOR_OPTION = "Belum Penjurusan (TPB)";

/**
 * Daftar Program Studi Sarjana (S1) resmi ITB per fakultas/sekolah untuk dropdown pemilihan prodi.
 * Catatan: Kolom `faculties[...].programs` & `description` di atas tetap menunggu verifikasi
 * penuh seksi Info Fakultas (PROMPT §5.3).
 */
export const FACULTY_PROGRAM_OPTIONS: Record<FacultyCode, readonly string[]> = {
  FMIPA: ["Matematika", "Fisika", "Astronomi", "Kimia", "Aktuaria"],
  SITH: [
    "Biologi",
    "Mikrobiologi",
    "Rekayasa Hayati",
    "Rekayasa Pertanian",
    "Rekayasa Kehutanan",
    "Teknologi Pascapanen",
  ],
  SF: ["Sains dan Teknologi Farmasi", "Farmasi Klinik dan Komunitas"],
  FITB: [
    "Teknik Geologi",
    "Meteorologi",
    "Oseanografi",
    "Teknik Geodesi dan Geomatika",
  ],
  FTTM: [
    "Teknik Pertambangan",
    "Teknik Perminyakan",
    "Teknik Geofisika",
    "Teknik Metalurgi",
  ],
  FTI: [
    "Teknik Kimia",
    "Teknik Fisika",
    "Teknik Industri",
    "Manajemen Rekayasa Industri",
    "Teknik Pangan",
    "Teknik Bioenergi dan Kemurgi",
  ],
  FTMD: ["Teknik Mesin", "Teknik Dirgantara", "Teknik Material"],
  FTSL: [
    "Teknik Sipil",
    "Teknik Lingkungan",
    "Teknik Kelautan",
    "Rekayasa Infrastruktur Lingkungan",
    "Teknik dan Pengelolaan Sumber Daya Air",
  ],
  "STEI-K": ["Teknik Informatika", "Sistem dan Teknologi Informasi"],
  "STEI-R": [
    "Teknik Elektro",
    "Teknik Tenaga Listrik",
    "Teknik Telekomunikasi",
    "Teknik Biomedis",
  ],
  SAPPK: ["Arsitektur", "Perencanaan Wilayah dan Kota"],
  FSRD: [
    "Seni Rupa",
    "Kriya",
    "Desain Interior",
    "Desain Komunikasi Visual",
    "Desain Produk",
  ],
  SBM: ["Manajemen", "Kewirausahaan"],
};

export function getProgramOptionsForFaculty(code: FacultyCode): string[] {
  return [...FACULTY_PROGRAM_OPTIONS[code], TPB_MAJOR_OPTION];
}

export function getFacultyByCode(code: FacultyCode): FacultyInfo {
  return faculties.find((f) => f.code === code) ?? faculties[8];
}
