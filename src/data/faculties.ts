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

export function getFacultyByCode(code: FacultyCode): FacultyInfo {
  return faculties.find((f) => f.code === code) ?? faculties[8];
}
