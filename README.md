# Acads Ikasatu ITB — IKASATU ITB, Solid

Portal akademik, direktori anggota, catatan prestasi, dan ruang dokumentasi bersama untuk **Ikatan Alumni Santo Thomas 1 (Ikasatu) ITB Angkatan 2026**. Kode dan struktur datanya dirancang rapi agar mudah dibaca, dikelola, dan diluncurkan oleh pengurus tanpa perlu membongkar komponen antarmuka.

---

## 1. Fitur & Halaman Utama

| Rute | Deskripsi |
| :--- | :--- |
| `/` | Redirect otomatis ke `/academic` |
| `/academic` | **01 Pustaka Materi** (folder melayang ala iOS per fakultas/semester dengan filter & pencarian), **02 Info Fakultas & Program Studi** (13 fakultas ITB), dan **03 Kalkulator IPK** lengkap dengan **pop-up Kalkulator Nilai Indeks per Mata Kuliah** (`UAS`, `UTS`, `2x KBF`, `Tugas`, tambah komponen kustom, batas indeks kustom, dan simulasi nilai minimal target indeks) |
| `/achievements` | Papan pencapaian & prestasi anggota Ikasatu ITB Angkatan 2026 lengkap dengan unggah foto dokumentasi dan alur izin perubahan untuk Admin |
| `/anggota` | Direktori & *spotlight* interaktif Penanggungjawab (Pj) dan Anggota Ikasatu ITB Angkatan 2026 (bisa klik panah maupun geser/swipe kiri-kanan), pencarian per nama/fakultas/prodi/tag, kontak opsional Instagram & ID LINE, serta tag bernuansa *classy* |
| `/dump` | *Infinite canvas* foto bersama (geser bebas, zoom, tampilan baris, tampilan daftar aksesibel, pembersihan metadata EXIF/GPS, dan laporan) |
| `/dump/admin` | Panel moderasi Admin `/dump` untuk menyetujui, menolak, atau menghapus foto kiriman |
| `/login` & `/profil` | Login Admin & Anggota, pendaftaran Anggota Angkatan 2026 dengan kode undangan (`IKASATU_INVITE_CODE`), edit profil + foto + Instagram + LINE, serta kelola tag & anggota oleh Admin |
| **Pop-up Hubungi Kami** | Tersedia di Navbar, Footer, & Pustaka Materi: menampilkan **CP 1 (`082368932200`)** & **CP 2 (`081260990326`)** dengan tautan WhatsApp langsung, tombol salin, dan **Edit Nomor CP (Admin)** |

---

## 2. Peta Folder Kode (Panduan Admin Manusia)

```text
src/
├── app/                      # Rute halaman & API server (Next.js App Router)
│   ├── academic/             # Halaman /academic
│   ├── achievements/         # Halaman /achievements
│   ├── anggota/              # Halaman /anggota
│   ├── dump/                 # Halaman /dump & /dump/admin
│   ├── login/ & profil/      # Halaman autentikasi & dashboard akun
│   ├── robots.ts & sitemap.ts# Konfigurasi SEO crawl & sitemap produksi
│   └── api/                  # Endpoint server-side (auth, dump, academic, achievements, media Drive, site contacts)
├── components/               # Komponen UI per halaman (academic, achievements, anggota, auth, dump, layout, ui)
├── data/                     # PUSAT DATA STATIS — tempat utama Admin mengubah teks, link Drive, anggota, & prestasi
│   ├── site.ts               # Identitas website, navigasi, foto hero/footer, kontak placeholder
│   ├── courses.ts            # Daftar mata kuliah, link Google Drive materi, & kurikulum fakultas
│   ├── faculties.ts          # 13 fakultas/sekolah ITB + daftar prodi resmi
│   ├── members.ts            # Data awal anggota Angkatan 2026
│   ├── achievements.ts       # Data awal prestasi Angkatan 2026
│   └── dumpSample.ts         # Kartu contoh lokal /dump sebelum Supabase terhubung
└── lib/                      # Logika perhitungan murni & integrasi server (mudah diuji unit test)
    ├── auth.ts               # Aturan izin peran Admin vs Anggota & sanitasi profil/kontak
    ├── courseGradeCalculator.ts # Hitung nilai indeks per matkul (UAS, UTS, 2x KBF, Tugas)
    ├── gpaCalculator.ts      # Hitung IP semester & IPK kumulatif
    ├── googleDriveStorage.ts # Integrasi folder "Storage Acads IKASATU" di Google Drive
    ├── siteContacts.ts       # Data & validasi daftar CP WhatsApp "Hubungi Kami"
    ├── members.ts            # Filter pencarian nama/fakultas/prodi/tag & urutan spotlight
    └── supabaseServer.ts     # Koneksi server Supabase (hanya berjalan di server)
```

---

## 3. Struktur Google Drive (`Storage Acads IKASATU`)

Seluruh berkas media dan arsip foto website terstruktur di akun Google Drive **`rezon123xb@gmail.com`** di dalam folder induk **`Storage Acads IKASATU`**:

| Folder / Subfolder | Google Drive Folder ID | Kegunaan |
| :--- | :--- | :--- |
| **`Storage Acads IKASATU`** (Induk) | `1qXkbkQnoX-mjBWanCNckjwEZDt2l8VQL` | Folder utama seluruh penyimpanan media website |
| `Foto Dump (Disetujui)` | `1pZ3HxOQ9kW8bB42b0g7US__QRG2eD3gY` | Foto `/dump` yang sudah disetujui admin & tampil ke publik |
| `Foto Dump (Antrean Moderasi)` | `1pRkIfbKh27rL6FdWJO0snZhLvB2zxvIF` | Foto `/dump` baru berstatus `menunggu` (privat via proxy admin) |
| `Foto Profil Anggota` | `14NykzTEsadPMHIUN5r1StjBczsBH1cZq` | Foto potret anggota yang diunggah dari `/profil` |
| `Background Profil Anggota` | `1sov9SsvgavkxjLdjb0Rgdwi-N7CfWA2s` | Foto latar belakang *spotlight* anggota `/anggota` |
| `Foto Prestasi (Achievements)` | `1GAXfXfaRmGk90MmEwpFcCfuIGD86khW8` | Foto dokumentasi prestasi yang diunggah di `/achievements` |
| `Aset Website` | `10PscMaVxggjSfVRsDPSEQzL_G5xCNbJ9` | Salinan aset statis (`hero-ikasatu.webp`, `footer-ikasatu.webp`, `logo-itb.png`) |

### Cara Kerja Penyimpanan Media (`src/lib/googleDriveStorage.ts`)
1. Setiap foto yang diunggah lewat `/dump`, `/profil`, atau `/achievements` diproses di server terlebih dahulu (`sharp`) untuk **menghapus metadata EXIF/GPS** dan dikonversi ke WebP.
2. Jika `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, dan `GOOGLE_DRIVE_REFRESH_TOKEN` terisi di environment variable server (`.env.local` / Vercel), file otomatis diunggah ke subfolder `Storage Acads IKASATU` di atas dan disajikan melalui proxy aman `/api/media/gdrive/[fileId]`.
3. Saat Admin menyetujui foto `/dump`, file dipindahkan otomatis di Google Drive dari `Foto Dump (Antrean Moderasi)` ke `Foto Dump (Disetujui)`. Foto berstatus `menunggu` diblokir oleh endpoint proxy (`403`) bila diakses tanpa sesi Admin.
4. Jika kredensial OAuth Drive belum diisi di server, sistem otomatis memakai Supabase Storage (`dump-pending`, `dump-approved`, `member-media`), atau Mode Simulasi Lokal jika `.env.local` kosong.

---

## 4. Menjalankan Secara Lokal

### Prasyarat
- **Node.js 20+** dan `npm`

### Langkah Menjalankan
```bash
npm install
npm run dev
```
Buka `http://localhost:3000`.

### Perintah Verifikasi
```bash
# Jalankan seluruh unit & integration test (termasuk IPK, nilai per matkul, EXIF, Drive helper, izin akun)
npm test

# Pengecekan tipe TypeScript ketat
npx tsc --noEmit --noUnusedLocals --noUnusedParameters

# Build produksi
npm run build
```

---

## 5. Setup Supabase & Environment Variables (`.env.local`)

### A. Jalankan Skema SQL di Supabase
1. Buat proyek baru di [Supabase](https://supabase.com/).
2. Buka **SQL Editor**, salin seluruh isi [`supabase/schema.sql`](./supabase/schema.sql), lalu klik **Run**.
3. Skema menyiapkan tabel (`dump_photos`, `dump_reports`, `tag_catalog`, `profiles`, `achievements`, `achievement_change_requests`, `academic_courses`, `faculty_profiles`, `site_settings`), Row Level Security (RLS), serta 3 Storage buckets cadangan.

### B. Salin `.env.example` ke `.env.local`
```bash
cp .env.example .env.local
```

| Variabel | Sifat | Kegunaan |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Publik | Project URL dari Supabase Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publik | `anon public` key dari Supabase Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | **Rahasia Server** | `service_role` secret key (**jangan** diberi awalan `NEXT_PUBLIC_`) |
| `DUMP_ADMIN_EMAILS` | Rahasia Server | Email Admin dipisahkan koma (mis. `admin@example.com`) |
| `DUMP_HASH_SALT` | Rahasia Server | String acak panjang untuk hashing IP rate-limit `/dump` |
| `IKASATU_INVITE_CODE` | Rahasia Server | Kode undangan untuk pendaftaran mandiri anggota di `/login` |
| `GOOGLE_DRIVE_CLIENT_ID` | Rahasia Server | Client ID OAuth 2.0 Google Cloud dengan scope `https://www.googleapis.com/auth/drive.file` / `drive` |
| `GOOGLE_DRIVE_CLIENT_SECRET` | Rahasia Server | Client Secret OAuth 2.0 |
| `GOOGLE_DRIVE_REFRESH_TOKEN` | **Rahasia Server** | Refresh token akun Google Drive `rezon123xb@gmail.com` untuk unggah/pindah/hapus file |
| `NEXT_PUBLIC_SITE_URL` | Publik (Opsional) | URL domain produksi (mis. `https://acads-ikasatu.vercel.app`) untuk Open Graph & `sitemap.xml` |

> **Cara Menyiapkan Admin Pertama:** Di Supabase **Authentication → Users → Add user**, buat akun email + kata sandi pengurus lalu masukkan email tersebut ke `DUMP_ADMIN_EMAILS` (atau ubah kolom `role` pada tabel `public.profiles` menjadi `'admin'`).

---

## 6. Menambah Fakultas, Mata Kuliah, & Mengedit Konten

- **Via Website (Admin / Anggota Bertag Akses):**
  - **Materi & Info Fakultas**: masuk di `/login` lalu buka `/academic` → klik **Tambah Materi** atau **Edit Pengenalan**.
  - **Prestasi**: buka `/achievements` → klik **Tambah Prestasi** (mendukung unggah foto langsung ke folder `Foto Prestasi (Achievements)`).
  - **CP Hubungi Kami**: masuk sebagai Admin → klik **Hubungi Kami** → klik **Edit Nomor CP (Admin)**.
  - **Anggota & Tag**: masuk sebagai Admin → buka `/profil` → tab **Kelola Anggota & Tag**.
- **Via Kode (`src/data/`):**
  - Edit `src/data/courses.ts` (`courseDriveLinks`, `coursesByCode`, `facultyCurricula`) — mata kuliah yang dipakai lintas fakultas cukup ditulis sekali di `coursesByCode` lalu dirujuk kodenya.
  - Edit `src/data/faculties.ts` (`faculties`) hanya berdasarkan halaman resmi `itb.ac.id`.

---

## 7. Checklist Persiapan Launching ke Vercel

### A. Sebelum Deploy
- [ ] Ganti seluruh tautan placeholder `"#placeholder-gdrive-..."` di `src/data/courses.ts` dengan folder Google Drive mata kuliah asli (`WI2003` dan `WI201X` tetap `null` bila tidak ada folder Drive).
- [ ] Ganti placeholder email & media sosial pada `src/data/site.ts`. Nomor WA CP 1 (`082368932200`) & CP 2 (`081260990326`) sudah terpasang bawaan di `src/lib/siteContacts.ts`.
- [ ] Ganti atau hapus entri contoh bertanda `isExample: true` di `src/data/members.ts` dan `src/data/achievements.ts`.
- [ ] Pastikan `supabase/schema.sql` sudah dijalankan di Supabase produksi.

### B. Deploy & Environment Variables di Vercel
- [ ] Hubungkan repositori ke Vercel (**Framework Preset: Next.js**).
- [ ] Isi seluruh variabel `.env.example` di Vercel **Settings → Environment Variables**.
- [ ] Set `NEXT_PUBLIC_SITE_URL` sesuai domain final Vercel, lalu lakukan **Redeploy** agar `robots.txt`, `sitemap.xml`, dan Open Graph card menggunakan domain resmi.

### C. Verifikasi Pasca-Deploy
- [ ] Uji login Admin & daftar Anggota memakai `IKASATU_INVITE_CODE`.
- [ ] Uji unggah foto di `/dump` → pastikan status `menunggu` TIDAK muncul di kanvas publik sebelum disetujui di `/dump/admin` dan file berpindah dari `Foto Dump (Antrean Moderasi)` ke `Foto Dump (Disetujui)` di `Storage Acads IKASATU`.
- [ ] Uji tombol **Hubungi Kami** → cek CP 1 & CP 2 mengarah ke WhatsApp dengan benar.
