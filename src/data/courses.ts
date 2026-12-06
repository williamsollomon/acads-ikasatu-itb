/**
 * =============================================================================
 * PANDUAN ADMIN — KATALOG MATA KULIAH & LINK DRIVE (src/data/courses.ts)
 * =============================================================================
 * 1. `courseDriveLinks`: isi URL Google Drive per kode matkul (isi `null` jika
 *    matkul memang tidak memiliki folder Drive).
 * 2. `coursesByCode`: definisi tiap matkul ditulis SATU KALI di sini (kode, nama,
 *    SKS, daftar semester, dan ringkasan).
 * 3. `facultyCurricula`: kaitkan kode matkul di atas ke masing-masing fakultas
 *    dan semester agar matkul lintas fakultas tidak perlu ditulis ulang.
 * =============================================================================
 */

import type { FacultyCode } from "@/data/faculties";

export interface CourseItem {
  code: string;
  name: string;
  sks: number;
  semester: string[];
  description: string;
  hasDriveFolder: boolean;
}

export interface FacultyCurriculum {
  faculty: FacultyCode;
  semesters: {
    id: string;
    label: string;
    courseCodes: string[];
  }[];
  /**
   * Opsional: isi jika link Google Drive suatu mata kuliah berbeda khusus untuk fakultas ini.
   */
  driveUrlOverrides?: Record<string, string>;
}

/**
 * Placeholder terpusat untuk tautan Google Drive per kode mata kuliah.
 * TODO: Ganti setiap "#placeholder-gdrive-..." dengan tautan folder Google Drive asli
 * saat arsip materi siap dipublikasikan.
 * Mata kuliah bernilai `null` (WI2003, WI201X) memang tidak memiliki folder Drive.
 */
export const courseDriveLinks: Record<string, string | null> = {
  MA1101: "#placeholder-gdrive-MA1101",
  FI1101: "#placeholder-gdrive-FI1101",
  KI1101: "#placeholder-gdrive-KI1101",
  WI1101: "#placeholder-gdrive-WI1101",
  WI1102: "#placeholder-gdrive-WI1102",
  WI1103: "#placeholder-gdrive-WI1103",
  WI1111: "#placeholder-gdrive-WI1111",
  WI1116: "#placeholder-gdrive-WI1116",
  IF1210: "#placeholder-gdrive-IF1210",
  IF1220: "#placeholder-gdrive-IF1220",
  IF1221: "#placeholder-gdrive-IF1221",
  IF1230: "#placeholder-gdrive-IF1230",
  II1200: "#placeholder-gdrive-II1200",
  WI2001: "#placeholder-gdrive-WI2001",
  WI2002: "#placeholder-gdrive-WI2002",
  WI2003: null,
  WI2005: "#placeholder-gdrive-WI2005",
  WI2006: "#placeholder-gdrive-WI2006",
  WI201X: null,
};

/**
 * Katalog utama mata kuliah (ditulis sekali, dirujuk lewat kode oleh tiap fakultas/semester).
 */
export const coursesByCode: Record<string, CourseItem> = {
  MA1101: {
    code: "MA1101",
    name: "Matematika I",
    sks: 4,
    semester: ["Semester 1 (TPB)"],
    description:
      "Dasar kalkulus satu peubah meliputi limit, turunan, aplikasi turunan, integral tak tentu dan tentu, serta teknik pengintegralan.",
    hasDriveFolder: true,
  },
  FI1101: {
    code: "FI1101",
    name: "Fisika Dasar I",
    sks: 3,
    semester: ["Semester 1 (TPB)"],
    description:
      "Mekanika klasik, kinematika, dinamika partikel dan benda tegar, usaha-energi, momentum, getaran, gelombang, dan termodinamika dasar.",
    hasDriveFolder: true,
  },
  KI1101: {
    code: "KI1101",
    name: "Kimia Dasar I",
    sks: 3,
    semester: ["Semester 1 (TPB)"],
    description:
      "Struktur atom, ikatan kimia, stoikiometri, termokimia, kesetimbangan kimia, serta sifat fisik larutan dan gas.",
    hasDriveFolder: true,
  },
  WI1101: {
    code: "WI1101",
    name: "Pancasila",
    sks: 2,
    semester: ["Semester 1 (TPB)"],
    description:
      "Pemahaman nilai-nilai Pancasila sebagai dasar negara, etika kebangsaan, dan landasan pengambilan keputusan dalam kehidupan akademik.",
    hasDriveFolder: true,
  },
  WI1102: {
    code: "WI1102",
    name: "Berpikir Komputasional",
    sks: 2,
    semester: ["Semester 1 (TPB)"],
    description:
      "Pengantar pemecahan masalah secara terstruktur melalui dekomposisi, pengenalan pola, abstraksi, dan perancangan algoritma dasar.",
    hasDriveFolder: true,
  },
  WI1103: {
    code: "WI1103",
    name: "Pengantar Prinsip Keberlanjutan",
    sks: 2,
    semester: ["Semester 1 (TPB)"],
    description:
      "Konsep keberlanjutan lingkungan, sosial, dan ekonomi serta peran sains dan rekayasa dalam menjawab tantangan global.",
    hasDriveFolder: true,
  },
  WI1111: {
    code: "WI1111",
    name: "Laboratorium Fisika Dasar",
    sks: 1,
    semester: ["Semester 1 (TPB)"],
    description:
      "Praktikum eksperimen fisika dasar yang melatih pengukuran, pengolahan ketidakpastian data, analisis grafik, dan penulisan laporan.",
    hasDriveFolder: true,
  },
  WI1116: {
    code: "WI1116",
    name: "Laboratorium Interaksi Komputer",
    sks: 1,
    semester: ["Semester 1 (TPB)"],
    description:
      "Praktikum dasar penggunaan lingkungan komputasi, pemrograman pengantar, serta eksplorasi perangkat lunak pendukung studi.",
    hasDriveFolder: true,
  },
  IF1210: {
    code: "IF1210",
    name: "Algoritma dan Pemrograman 1",
    sks: 3,
    semester: ["Semester 2 IF", "Semester 2 STI"],
    description:
      "Fundamental pemrograman terstruktur, tipe data, percabangan, pengulangan, subprogram, pemrosesan larik, dan dasar struktur data.",
    hasDriveFolder: true,
  },
  IF1220: {
    code: "IF1220",
    name: "Matematika Diskrit",
    sks: 3,
    semester: ["Semester 2 IF"],
    description:
      "Himpunan, relasi, fungsi, induksi matematika, kombinatorika, teori bilangan, graf, dan pohon sebagai fondasi ilmu komputer.",
    hasDriveFolder: true,
  },
  IF1221: {
    code: "IF1221",
    name: "Logika Komputasional",
    sks: 2,
    semester: ["Semester 2 IF"],
    description:
      "Logika proposisional, logika predikat, sistem deduksi, pembuktian formal, dan penerapannya dalam penalaran komputasional.",
    hasDriveFolder: true,
  },
  IF1230: {
    code: "IF1230",
    name: "Organisasi dan Arsitektur Komputer",
    sks: 3,
    semester: ["Semester 2 IF"],
    description:
      "Representasi data biner, arsitektur set instruksi, organisasi prosesor, hierarki memori, serta cara kerja komputer tingkat rendah.",
    hasDriveFolder: true,
  },
  II1200: {
    code: "II1200",
    name: "Pengantar Sistem dan Teknologi Informasi",
    sks: 3,
    semester: ["Semester 2 STI"],
    description:
      "Konsep sistem informasi, komponen teknologi informasi, proses bisnis, tata kelola, dan peran TI dalam organisasi modern.",
    hasDriveFolder: true,
  },
  WI2001: {
    code: "WI2001",
    name: "Pengenalan Rekayasa dan Desain",
    sks: 3,
    semester: ["Semester 2 IF", "Semester 2 STI"],
    description:
      "Proses perancangan rekayasa berbasis proyek tim mulai dari identifikasi masalah, pembuatan prototipe, hingga pengujian solusi.",
    hasDriveFolder: true,
  },
  WI2002: {
    code: "WI2002",
    name: "Literasi Data dan Inteligensi Artifisial",
    sks: 2,
    semester: ["Semester 2 IF", "Semester 2 STI"],
    description:
      "Pemahaman analisis data, visualisasi, prinsip dasar kecerdasan buatan, serta etika pemanfaatannya secara kritis dan bertanggung jawab.",
    hasDriveFolder: true,
  },
  WI2003: {
    code: "WI2003",
    name: "Olah Raga",
    sks: 1,
    semester: ["Semester 2 STI"],
    description:
      "Aktivitas kebugaran jasmani dan pengembangan kebiasaan hidup sehat selama masa perkuliahan.",
    hasDriveFolder: false,
  },
  WI2005: {
    code: "WI2005",
    name: "Bahasa Indonesia",
    sks: 2,
    semester: ["Semester 2 IF", "Semester 2 STI"],
    description:
      "Keterampilan berbahasa Indonesia ilmiah untuk penulisan karya akademik, struktur paragraf, sitasi, dan penyampaian gagasan.",
    hasDriveFolder: true,
  },
  WI2006: {
    code: "WI2006",
    name: "Kewarganegaraan",
    sks: 2,
    semester: ["Semester 2 STI"],
    description:
      "Hak dan kewajiban warga negara, demokrasi, konstitusi, wawasan nusantara, serta kontribusi mahasiswa bagi masyarakat.",
    hasDriveFolder: true,
  },
  WI201X: {
    code: "WI201X",
    name: "Agama",
    sks: 2,
    semester: ["Semester 2 STI"],
    description:
      "Pembinaan karakter, etika, dan nilai-nilai spiritual sesuai agama yang dianut mahasiswa dalam kehidupan bermasyarakat dan berprofesi.",
    hasDriveFolder: false,
  },
};

/**
 * Kurikulum per fakultas.
 * Hanya STEI-K yang memiliki data; fakultas lain belum diisi dan akan menampilkan keadaan kosong.
 */
export const facultyCurricula: Partial<Record<FacultyCode, FacultyCurriculum>> = {
  "STEI-K": {
    faculty: "STEI-K",
    semesters: [
      {
        id: "sem-1-tpb",
        label: "Semester 1 (TPB)",
        courseCodes: [
          "MA1101",
          "FI1101",
          "KI1101",
          "WI1101",
          "WI1102",
          "WI1103",
          "WI1111",
          "WI1116",
        ],
      },
      {
        id: "sem-2-if",
        label: "Semester 2 IF",
        courseCodes: [
          "IF1210",
          "IF1220",
          "IF1221",
          "IF1230",
          "WI2001",
          "WI2002",
          "WI2005",
        ],
      },
      {
        id: "sem-2-sti",
        label: "Semester 2 STI",
        courseCodes: [
          "II1200",
          "IF1210",
          "WI2001",
          "WI2002",
          "WI2003",
          "WI2005",
          "WI2006",
          "WI201X",
        ],
      },
    ],
  },
};

export function resolveCourseDriveUrl(
  courseCode: string,
  faculty: FacultyCode
): string | null {
  const override = facultyCurricula[faculty]?.driveUrlOverrides?.[courseCode];
  if (override) return override;
  return courseDriveLinks[courseCode] ?? null;
}

export function isPlaceholderDriveUrl(url: string | null): boolean {
  return Boolean(url && url.startsWith("#placeholder-"));
}
