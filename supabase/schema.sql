-- =============================================================================
-- Acads Ikasatu ITB — Skema Database & Storage untuk Halaman /dump
-- Jalankan file ini di Supabase SQL Editor.
-- =============================================================================

create extension if not exists pgcrypto;

-- 1. Tabel utama foto kiriman pengunjung
create table if not exists public.dump_photos (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'menunggu'
    check (status in ('menunggu', 'disetujui', 'ditolak')),
  caption text check (caption is null or char_length(caption) <= 120),
  storage_path text not null,
  thumb_path text not null,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  uploader_hash text not null,
  report_count integer not null default 0 check (report_count >= 0),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create index if not exists idx_dump_photos_status_created
  on public.dump_photos (status, created_at desc);

create index if not exists idx_dump_photos_uploader_created
  on public.dump_photos (uploader_hash, created_at desc);

-- 2. Tabel laporan konten dari pengunjung
create table if not exists public.dump_reports (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.dump_photos(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 240),
  reporter_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_dump_reports_photo_id
  on public.dump_reports (photo_id);

-- 3. Row Level Security (RLS)
alter table public.dump_photos enable row level security;
alter table public.dump_reports enable row level security;

-- Hanya foto berstatus 'disetujui' yang boleh dibaca publik
drop policy if exists "Publik hanya membaca foto disetujui" on public.dump_photos;
create policy "Publik hanya membaca foto disetujui"
  on public.dump_photos
  for select
  to anon, authenticated
  using (status = 'disetujui');

-- Tidak ada policy INSERT/UPDATE/DELETE untuk anon/authenticated pada dump_photos maupun dump_reports.
-- Semua penulisan, moderasi, dan laporan diproses oleh Route Handler server memakai SUPABASE_SERVICE_ROLE_KEY.

-- 4. Storage Buckets
-- Bucket PRIVAT untuk foto berstatus 'menunggu' (TIDAK BISA diakses publik lewat URL)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dump-pending',
  'dump-pending',
  false,
  10485760,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760;

-- Bucket PUBLIK khusus foto yang sudah disetujui admin
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dump-approved',
  'dump-approved',
  true,
  10485760,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 10485760;

-- Policy Storage: publik hanya boleh membaca file di bucket dump-approved
drop policy if exists "Publik baca dump-approved" on storage.objects;
create policy "Publik baca dump-approved"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'dump-approved');

-- Bucket dump-pending sengaja TANPA policy anon/authenticated agar tidak pernah dapat diakses publik.

-- =============================================================================
-- 5. Sistem Akun (Admin & Anggota), 2 Jenis Tag, & Konten Lintas Halaman
-- =============================================================================

-- Tambahkan kolom kepemilikan akun pada dump_photos (untuk edit foto milik sendiri)
alter table public.dump_photos
  add column if not exists owner_user_id uuid references auth.users(id) on delete set null;

-- Katalog Tag Biasa (tampilan identitas di halaman /anggota)
create table if not exists public.tag_catalog (
  slug text primary key,
  label text not null unique,
  tone text not null default 'stone'
    check (tone in (
      'rose', 'terracotta', 'amber', 'olive', 'emerald', 'teal',
      'sky', 'blue', 'indigo', 'violet', 'slate', 'stone'
    )),
  created_at timestamptz not null default now()
);

insert into public.tag_catalog (slug, label, tone)
values
  ('si-imut', 'si imut', 'rose'),
  ('pelawak', 'pelawak', 'amber'),
  ('ambiezz-abiezz', 'ambiezz abiezz', 'blue'),
  ('bossy', 'bossy', 'slate')
on conflict (slug) do nothing;

-- Profil Anggota & Role Akun
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'anggota'
    check (role in ('admin', 'anggota')),
  member_id text unique not null,
  name text not null,
  year integer not null check (year >= 1950 and year <= 2100),
  academic_status text not null default 'Mahasiswa'
    check (academic_status in ('Mahasiswa', 'Alumni')),
  role_type text not null default 'anggota'
    check (role_type in ('pj', 'anggota')),
  faculty text not null,
  major text not null default '',
  quote text not null default '',
  bio text not null default '',
  photo_url text,
  bg_color text not null default '#524352',
  bg_image_url text,
  profile_url text,
  profile_label text,
  cosmetic_tags text[] not null default '{}',
  access_tags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_year
  on public.profiles (year desc);

-- Tabel Achievements & Permintaan Perubahan (siap untuk Tahap B)
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  year integer not null check (year >= 1950 and year <= 2100),
  title text not null,
  recipients text[] not null default '{}',
  description text not null default '',
  image_url text,
  image_alt text,
  detail_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.achievement_change_requests (
  id uuid primary key default gen_random_uuid(),
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  requested_by uuid references auth.users(id) on delete set null,
  action_type text not null check (action_type in ('edit', 'delete')),
  proposed_payload jsonb,
  reason text not null default '',
  status text not null default 'menunggu'
    check (status in ('menunggu', 'disetujui', 'ditolak')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- Tabel Pustaka Materi & Pengenalan Fakultas/Prodi (siap untuk Tahap B)
create table if not exists public.academic_courses (
  id uuid primary key default gen_random_uuid(),
  faculty text not null,
  semester_label text not null,
  code text not null,
  name text not null,
  sks integer not null check (sks >= 1 and sks <= 6),
  description text not null default '',
  drive_url text,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faculty_profiles (
  faculty text primary key,
  full_name text not null,
  description text,
  official_url text,
  programs jsonb not null default '[]'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- RLS untuk tabel baru: publik hanya boleh SELECT; seluruh mutasi melalui server Route Handlers
alter table public.tag_catalog enable row level security;
alter table public.profiles enable row level security;
alter table public.achievements enable row level security;
alter table public.achievement_change_requests enable row level security;
alter table public.academic_courses enable row level security;
alter table public.faculty_profiles enable row level security;

drop policy if exists "Publik baca tag_catalog" on public.tag_catalog;
create policy "Publik baca tag_catalog"
  on public.tag_catalog for select to anon, authenticated using (true);

drop policy if exists "Publik baca profil anggota" on public.profiles;
create policy "Publik baca profil anggota"
  on public.profiles for select to anon, authenticated using (true);

drop policy if exists "Publik baca achievements" on public.achievements;
create policy "Publik baca achievements"
  on public.achievements for select to anon, authenticated using (true);

drop policy if exists "Publik baca academic_courses" on public.academic_courses;
create policy "Publik baca academic_courses"
  on public.academic_courses for select to anon, authenticated using (true);

drop policy if exists "Publik baca faculty_profiles" on public.faculty_profiles;
create policy "Publik baca faculty_profiles"
  on public.faculty_profiles for select to anon, authenticated using (true);

-- Bucket Storage untuk potret & background spotlight anggota (dibersihkan EXIF di server)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'member-media',
  'member-media',
  true,
  8388608,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 8388608;

drop policy if exists "Publik baca member-media" on storage.objects;
create policy "Publik baca member-media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'member-media');

-- =============================================================================
-- 6. Pengaturan Situs (Hubungi Kami CP) & Kontak Opsional Anggota
-- =============================================================================

alter table public.profiles
  add column if not exists instagram text;

alter table public.profiles
  add column if not exists line_id text;

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Publik baca site_settings" on public.site_settings;
create policy "Publik baca site_settings"
  on public.site_settings for select to anon, authenticated using (true);
