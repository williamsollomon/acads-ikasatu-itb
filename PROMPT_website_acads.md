# Tugas: Bangun Website Acads (Academic Library)
 
## 0. Isian dari saya
- Nama website: Acads Ikasatu ITB
- Tagline: Ikasatu ITB Solid
- Logo: buat placeholder teks
- Link Google Drive per mata kuliah: pakai placeholder
- Link kontak, media sosial, email: placeholder dulu
- Referensi infinite canvas: folder `referensi/`, file berawalan `canvas-`
- Referensi folder melayang: folder `referensi/`, file berawalan `folder-`
 
Jika belum diisi, pakai placeholder yang jelas dan kumpulkan di satu file konfigurasi. Jangan mengarang link, email, atau alamat.
 
## 1. Tujuan
Drive akademik untuk anggota Ikasatu (Ikatan Alumni Santo Thomas 1) yang berkuliah di ITB, dari berbagai fakultas dan jurusan. Harus mudah diteruskan dan diisi oleh angkatan berikutnya.
1. Arsip materi per mata kuliah (folder melayang)
2. Informasi fakultas dan jurusan
3. Kalkulator IP semester dan IPK
4. Dump: infinite canvas berisi foto kiriman pengunjung
5. Changelog website
 
Referensi fitur: https://acads.steik-site.com/academic
Tiru struktur dan fungsinya saja. Jangan salin logo, nama angkatan, gambar, atau teksnya.
 
## 2. Arah desain
Kesan yang dicari: hangat, editorial, playful tapi tenang, seperti dibuat manusia.
 
Referensi:
- Arc versi lama: kanvas krem, biru royal pekat, aksen koral, bentuk membulat, tekstur grain, tepi bagian bergelombang. Catatan: arc.net sekarang hanya halaman perpisahan, jadi pakai deskripsi ini.
- https://www.diabrowser.com/ : ruang lega, off-white, judul besar, fitur bernomor 01/02/03
- https://www.diabrowser.com/changelog/windows : tata letak changelog
- Gaya Claude: kertas hangat, serif, aksen terracotta, garis tipis, minim hiasan
 
Ambil nuansanya saja. Jangan memakai aset, logo, ilustrasi, atau font berbayar milik mereka.
 
Token awal (satu tema terang):
- Latar: #FBF7EC
- Teks: #1F1B16
- Biru utama: #3139FB
- Terracotta/koral: #C96442
- Garis: #E5DDCB
 
Font (Google Fonts):
- Judul: Fraunces atau Instrument Serif
- Isi: Source Serif 4 atau Newsreader
- Semua teks antarmuka serif; angka di tabel pakai tabular figures jika tersedia
 
Larangan keras (tampilan "buatan AI"):
- TIDAK ADA gradient dalam bentuk apa pun: latar, teks, tombol, border, glow
- Tidak ada blob neon, glassmorphism di mana-mana, atau ungu-biru bercahaya
- Tidak ada deretan tiga kartu generik berikon
- Tidak memakai emoji sebagai ikon
- Warna solid; kedalaman dari garis, bayangan lembut, dan grain halus
 
## 3. Teknologi
- Next.js (App Router), TypeScript, Tailwind CSS, siap deploy ke Vercel
- Konten statis (mata kuliah, jurusan, changelog, link) di `src/data/`
- Kalkulator: localStorage, tanpa login
- Dump: Supabase (database, storage, autentikasi admin)
- Rahasia hanya di environment variable server; sediakan `.env.example`
- Bahasa antarmuka: Indonesia
 
## 4. Navigasi
Rute: `/academic`, `/dump`, `/changelog`. Rute `/` redirect ke `/academic`.
Navbar: logo, Academic, Dump, Changelog, tombol "Hubungi Kami". Di ponsel jadi menu hamburger. Footer: logo, tagline, media sosial, kontak, hak cipta.
 
## 5. Halaman `/academic`
 
### 5.1 Hero dengan ink trail
- Judul besar serif "Acads Ikasatu ITB", tagline, satu paragraf, tombol lompat ke tiap bagian
- Kursor atau jari meninggalkan jejak tinta yang mengalir lalu memudar
- Canvas 2D, goresan solid dengan ketebalan mengikuti kecepatan gerak; warna biru atau tinta gelap, tanpa gradient
- Teks tetap terbaca dan tombol tetap bisa diklik
- Sentuhan di ponsel tidak boleh mengganggu scroll
- Berhenti saat di luar layar; nonaktif jika `prefers-reduced-motion`
 
### 5.2 Library: folder melayang ala iOS
- Setiap mata kuliah tampil sebagai ikon folder dengan kode, nama, SKS
- Folder mengambang halus (naik-turun beberapa piksel, fase berbeda-beda)
- Hover/tekan: terangkat, bayangan membesar
- Klik: folder membesar dengan animasi spring menjadi panel seperti membuka folder di iOS; latar diredupkan dan di-blur
- Panel berisi deskripsi, SKS, tombol "Buka di Google Drive" (tab baru)
- Tutup dengan Esc, klik di luar, atau tombol tutup
- Tanpa folder Drive: panel tetap terbuka, tombol diganti keterangan
- Bisa dipakai dengan keyboard; animasi mati jika reduced motion
- Filter bertingkat: pilih fakultas/sekolah, lalu semester atau jalur
- Pencarian nama atau kode, bekerja bersama filter
- Pilihan fakultas terakhir diingat di browser
 
Daftar fakultas/sekolah: FMIPA, SITH, SF, FITB, FTTM, FTI, FTMD, FTSL, STEI-K, STEI-R, SAPPK, FSRD, SBM.
 
Struktur data: fakultas, lalu semester/jalur, lalu mata kuliah. Mata kuliah yang dipakai beberapa fakultas ditulis sekali dan dirujuk lewat kode. Jika kurikulum berbeda, link Drive boleh dibedakan per fakultas.
 
Hanya STEI-K yang sudah punya data (di bawah). Fakultas lain tampilkan keadaan kosong "Materi belum tersedia". JANGAN mengarang mata kuliah, kode, atau SKS untuk fakultas lain.
 
Data STEI-K (kode, nama, SKS):
 
Semester 1 (TPB):
- MA1101 Matematika I, 4
- FI1101 Fisika Dasar I, 3
- KI1101 Kimia Dasar I, 3
- WI1101 Pancasila, 2
- WI1102 Berpikir Komputasional, 2
- WI1103 Pengantar Prinsip Keberlanjutan, 2
- WI1111 Laboratorium Fisika Dasar, 1
- WI1116 Laboratorium Interaksi Komputer, 1
 
Semester 2 IF:
- IF1210 Algoritma dan Pemrograman 1, 3
- IF1220 Matematika Diskrit, 3
- IF1221 Logika Komputasional, 2
- IF1230 Organisasi dan Arsitektur Komputer, 3
- WI2001 Pengenalan Rekayasa dan Desain, 3
- WI2002 Literasi Data dan Inteligensi Artifisial, 2
- WI2005 Bahasa Indonesia, 2

Semester 2 STI:
- II1200 Pengantar Sistem dan Teknologi Informasi, 3
- IF1210 Algoritma dan Pemrograman 1, 3
- WI2001 Pengenalan Rekayasa dan Desain, 3
- WI2002 Literasi Data dan Inteligensi Artifisial, 2
- WI2003 Olah Raga, 1 (tanpa folder)
- WI2005 Bahasa Indonesia, 2
- WI2006 Kewarganegaraan, 2
- WI201X Agama, 2 (tanpa folder)
 
Field `semester: string[]` agar satu matkul bisa masuk beberapa tab. Tulis deskripsi singkat sendiri.
 
### 5.3 Info fakultas dan jurusan
Ringkas per fakultas: nama lengkap, deskripsi, daftar program studi, tombol "Info selengkapnya" ke halaman resmi ITB. Data dari file; yang belum diverifikasi dibiarkan kosong, jangan dikarang.
 
Yang sudah ada, untuk STEI-K:
- Teknik Informatika: https://itb.ac.id/program-studi-sarjana-informatika
- Sistem dan Teknologi Informasi: https://itb.ac.id/program-studi-sarjana-sistem-dan-teknologi-informasi
 
### 5.4 Kalkulator IPK
Tampilan: IP semester aktif dan IPK keseluruhan; tabel (nama, SKS, nilai, hapus); tombol tambah mata kuliah, simpan, tambah semester, reset; daftar semester beserta IP.
 
Data awal: pengguna memilih fakultas. STEI-K terisi TPB, Semester 2 IF, dan Semester 2 STI sesuai data di atas dengan nilai awal A. Fakultas lain mulai dari satu semester kosong yang bisa diisi sendiri.
 
Bobot: A=4, AB=3.5, B=3, BC=2.5, C=2, D=1, E=0.
 
Aturan:
- IP = jumlah (SKS x bobot) / jumlah SKS pada semester itu
- IPK = jumlah (SKS x bobot) semester yang dihitung / jumlah SKS-nya, bukan rata-rata IP
- Semester 2 IF dan STI adalah jalur alternatif: sediakan pilihan jalur; IPK menghitung TPB, jalur terpilih, dan semester tambahan
- 2 desimal; SKS nol tampilkan "-"
- Hasil berubah langsung; "Simpan" menulis ke localStorage dengan konfirmasi
- Reset dan hapus semester minta konfirmasi
- SKS bilangan bulat 1 sampai 6
- Data localStorage rusak tidak boleh membuat error
 
## 6. Halaman `/dump`: infinite canvas foto
 
### 6.1 Canvas
- Bisa digeser tanpa batas (drag/sentuh) dan di-zoom (scroll/pinch)
- Foto tersebar seperti ditempel di meja: posisi dan rotasi sedikit acak tetapi tetap sama setiap dibuka
- Tiap foto berbingkai dengan keterangan tanggal unggah (format "5 Desember 2026") dan caption opsional
- Klik untuk memperbesar
- Tombol "Kembali ke tengah" dan tombol zoom
- Hanya render foto yang terlihat, muat bertahap, pakai thumbnail
- Sediakan juga tampilan daftar sebagai alternatif aksesibel
- Tampilkan keadaan kosong, memuat, dan gagal
 
### 6.2 Unggah foto
- Tombol "Dump foto", tanpa akun
- JPG, PNG, WebP; maksimal 10 MB per file asli
- Dikompres di browser sebelum dikirim, lalu divalidasi dan di-encode ulang di server
- Hapus metadata EXIF (termasuk lokasi GPS)
- Caption opsional maksimal 120 karakter
- Tanggal diisi otomatis oleh server
- Pengunggah mencentang bahwa ia berhak membagikan foto dan orang di dalamnya setuju
 
### 6.3 Moderasi (wajib)
- Foto baru berstatus "menunggu" dan tidak publik sampai disetujui admin
- Foto yang belum disetujui tidak boleh bisa diakses publik, termasuk lewat URL storage
- Halaman admin berlogin: setujui, tolak, hapus
- Tombol "Laporkan" pada setiap foto
- Batasi jumlah unggahan per pengunjung per jam
- Atur Row Level Security di Supabase; service key tidak pernah sampai ke browser
 
## 7. Halaman `/changelog`
Terinspirasi changelog Dia:
- Judul besar serif dan satu gambar sampul milik sendiri (placeholder)
- Navigasi lompat per bulan
- Entri: tanggal, judul, versi, ringkasan miring, daftar perubahan
- Satu kolom, ruang lega, pemisah garis tipis
- Data dari file; isi satu entri contoh yang ditandai sebagai contoh
 
## 8. Kualitas
- Mobile-first, rapi mulai lebar 360px
- Navigasi keyboard, label input, kontras cukup
- Animasi ringan di ponsel kelas menengah
- Metadata SEO dan Open Graph
 
## 9. Cara kerja
Tampilkan rencana dan struktur folder dulu. Lalu kerjakan per tahap, berhenti di akhir tiap tahap agar saya cek:
1. Design system (token, font, komponen dasar) dan layout
2. Folder melayang, filter, info jurusan
3. Kalkulator beserta unit test (logika hitung di fungsi murni)
4. Ink trail
5. Dump: database, unggah, moderasi, baru canvas
6. Changelog, penyempurnaan, README (menjalankan, setup Supabase, mengedit data, deploy, cara menambah fakultas dan mata kuliah, serah terima ke pengurus angkatan berikutnya)
 
Jika referensi visual tidak bisa dibuka, jangan menebak diam-diam: minta screenshot.
 
## 10. Kriteria selesai
- `npm run build` dan test lolos
- Tidak ada `linear-gradient`, `radial-gradient`, atau `conic-gradient` di kode
- Uji hitung: semester A berisi (4 SKS, A), (3 SKS, B), (3 SKS, AB) menghasilkan IP 3.55. Semester B berisi (2 SKS, C), (3 SKS, BC) menghasilkan IP 2.30. IPK keduanya 3.13
- Data kalkulator tetap ada setelah disimpan dan dimuat ulang
- Foto yang belum disetujui tidak bisa dilihat publik
- Foto hasil unggah tidak lagi menyimpan data GPS
- Tidak ada scroll horizontal di 360px
 
Laporkan apa yang sudah diuji, apa yang belum, dan placeholder yang masih harus saya isi.
 