/**
 * =============================================================================
 * PANDUAN ADMIN — DATA PRESTASI & PENCAPAIAN (src/data/achievements.ts)
 * =============================================================================
 * - Data bawaan yang tampil pada halaman /achievements (Mode Simulasi Lokal).
 * - Saat Supabase terhubung, Admin dan Anggota dapat menambah prestasi langsung
 *   lewat UI; perubahan/hapus oleh Anggota dikirim ke antrean izin Admin.
 * =============================================================================
 */

export interface AchievementItem {
  id: string;
  /** Tahun pencapaian (otomatis dikelompokkan dari tahun terbaru ke terlama) */
  year: number;
  /** Judul pencapaian, mis. peringkat dan nama kompetisi */
  title: string;
  /** Daftar nama anggota Ikasatu ITB yang meraih pencapaian */
  recipients: string[];
  /** Ringkasan singkat pencapaian (peringkat, tingkat, penyelenggara) */
  description: string;
  /** Path gambar di public/images/achievements/... atau null jika belum tersedia */
  imageUrl: string | null;
  imageAlt?: string;
  /** Tautan opsional ke berita/dokumentasi resmi, atau null jika belum tersedia */
  detailUrl: string | null;
  /** Tandai true hanya untuk entri contoh agar mudah dikenali dan diganti pengurus */
  isExample?: boolean;
}

/**
 * Daftar prestasi anggota Ikasatu ITB.
 *
 * Cara mengisi:
 * 1. Hapus entri bertanda `isExample: true` jika data asli sudah siap.
 * 2. Tambahkan objek AchievementItem baru sesuai format di bawah.
 * 3. Pengelompokan berdasarkan `year` (terbaru di atas) dilakukan otomatis.
 */
export const achievements: AchievementItem[] = [
  {
    id: "contoh-prestasi-2026",
    year: 2026,
    title: "[Contoh] Juara 1 Kompetisi Nasional Bidang Sains & Teknologi",
    recipients: ["Nama Anggota 1 (Contoh)", "Nama Anggota 2 (Contoh)"],
    description:
      "Entri contoh untuk menunjukkan tampilan prestasi dengan beberapa anggota penerima. Ganti judul, daftar penerima, deskripsi, serta tambahkan foto dokumentasi di src/data/achievements.ts.",
    imageUrl: null,
    imageAlt: "Placeholder foto dokumentasi prestasi anggota Ikasatu ITB",
    detailUrl: null,
    isExample: true,
  },
];
