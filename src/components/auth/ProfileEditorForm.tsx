"use client";

import { useEffect, useMemo, useState } from "react";
import {
  faculties,
  getProgramOptionsForFaculty,
  type FacultyCode,
} from "@/data/faculties";
import type { MemberItem } from "@/data/members";
import {
  MEMBER_BG_COLOR_PRESETS,
  type AuthUser,
} from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import { MemberTagBadges } from "@/components/anggota/MemberTagBadges";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { CheckIcon, KeyIcon, TagIcon, UploadIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

interface ProfileEditorFormProps {
  user: AuthUser;
  member: MemberItem | undefined;
}

export function ProfileEditorForm({ user, member }: ProfileEditorFormProps) {
  const { tagCatalog, updateSelfProfile, uploadProfileMedia } = useAuth();

  const [name, setName] = useState(member?.name ?? user.name);
  const [faculty, setFaculty] = useState<FacultyCode>(member?.faculty ?? "STEI-K");
  const [major, setMajor] = useState(
    member?.major ?? getProgramOptionsForFaculty(member?.faculty ?? "STEI-K")[0] ?? "",
  );
  const [quote, setQuote] = useState(member?.quote ?? "");
  const [bio, setBio] = useState(member?.bio ?? "");
  const [bgColor, setBgColor] = useState(member?.bgColor ?? "#524352");
  const [photoUrl, setPhotoUrl] = useState<string | null>(member?.photoUrl ?? null);
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(
    member?.bgImageUrl ?? null,
  );
  const [profileUrl, setProfileUrl] = useState(member?.profileUrl ?? "");
  const [profileLabel, setProfileLabel] = useState(member?.profileLabel ?? "");
  const [instagram, setInstagram] = useState(member?.instagram ?? "");
  const [lineId, setLineId] = useState(member?.lineId ?? "");
  const [cosmeticTags, setCosmeticTags] = useState<string[]>(
    member?.cosmeticTags ?? user.cosmeticTags,
  );

  const [uploadingKind, setUploadingKind] = useState<"avatar" | "bg" | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(
    null,
  );

  const facultyOptions = useMemo<CustomSelectOption<FacultyCode>[]>(
    () =>
      faculties.map((fac) => ({
        value: fac.code,
        badge: fac.code,
        label: fac.fullName,
        triggerLabel: fac.fullName,
      })),
    [],
  );

  const majorOptions = useMemo<CustomSelectOption<string>[]>(() => {
    const base = getProgramOptionsForFaculty(faculty);
    const list = major && !base.includes(major) ? [major, ...base] : base;
    return list.map((prog) => ({ value: prog, label: prog }));
  }, [faculty, major]);

  function handleFacultyChange(nextFaculty: FacultyCode) {
    setFaculty(nextFaculty);
    const programs = getProgramOptionsForFaculty(nextFaculty);
    setMajor(programs[0] ?? "");
  }

  useEffect(() => {
    if (!member) return;
    setName(member.name);
    setFaculty(member.faculty);
    setMajor(member.major);
    setQuote(member.quote);
    setBio(member.bio);
    setBgColor(member.bgColor ?? "#524352");
    setPhotoUrl(member.photoUrl);
    setBgImageUrl(member.bgImageUrl ?? null);
    setProfileUrl(member.profileUrl ?? "");
    setProfileLabel(member.profileLabel ?? "");
    setInstagram(member.instagram ?? "");
    setLineId(member.lineId ?? "");
    setCosmeticTags(member.cosmeticTags ?? []);
  }, [member]);

  function toggleCosmeticTag(slug: string) {
    setCosmeticTags((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  }

  async function handleFileUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    kind: "avatar" | "bg",
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingKind(kind);
    try {
      const res = await uploadProfileMedia(file, kind);
      if (!res.ok || !res.url) {
        setFeedback({ type: "error", text: res.error ?? "Gagal mengunggah foto." });
        return;
      }
      if (kind === "avatar") setPhotoUrl(res.url);
      else setBgImageUrl(res.url);
      setFeedback({
        type: "ok",
        text:
          kind === "avatar"
            ? "Foto potret diperbarui (klik Simpan Perubahan untuk menerapkan)."
            : "Foto latar belakang display diperbarui (klik Simpan Perubahan untuk menerapkan).",
      });
    } finally {
      setUploadingKind(null);
      event.target.value = "";
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await updateSelfProfile({
        name,
        faculty,
        major,
        quote,
        bio,
        photoUrl,
        bgColor,
        bgImageUrl,
        profileUrl: profileUrl.trim() || null,
        profileLabel: profileLabel.trim() || null,
        instagram: instagram.trim() || null,
        lineId: lineId.trim() || null,
        cosmeticTags,
      });
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Gagal menyimpan profil." });
        return;
      }
      setFeedback({
        type: "ok",
        text: "Profil & tampilan spotlight di halaman /anggota berhasil diperbarui.",
      });
    } finally {
      setSaving(false);
    }
  }

  const accessTags = member?.accessTags ?? user.accessTags;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[28px] bg-white border border-hairline p-6 sm:p-8 shadow-subtle space-y-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-subtle">
            PROFIL &amp; DISPLAY /ANGGOTA
          </p>
          <h2 className="mt-1 text-2xl font-light tracking-tight text-ink">
            Edit Identitas Saya
          </h2>
        </div>

        {/* Mini Preview Warna & Background Spotlight */}
        <div
          className="relative h-14 w-36 overflow-hidden rounded-xl border border-hairline shrink-0"
          style={{ backgroundColor: bgColor }}
          title="Pratinjau warna & latar spotlight"
        >
          {bgImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bgImageUrl}
              alt=""
              className="h-full w-full object-cover opacity-40"
            />
          ) : null}
          <span className="absolute inset-x-2 bottom-1.5 font-mono text-[10px] text-white truncate">
            {bgColor}
          </span>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "rounded-2xl border px-4 py-3 text-xs sm:text-sm",
            feedback.type === "error"
              ? "bg-canvas border-[#C96442] text-[#9B3B1E]"
              : "bg-canvas border-ink text-ink"
          )}
        >
          {feedback.text}
        </div>
      )}

      {/* Identitas Dasar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="self-name" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
            Nama Lengkap
          </label>
          <input
            id="self-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <span className="block font-mono text-[11px] uppercase tracking-wider text-muted">
            Angkatan
          </span>
          <div className="h-11 w-full rounded-xl bg-canvas/70 border border-hairline px-3.5 flex items-center justify-between text-sm text-muted">
            <span className="font-mono font-medium text-ink tabular-nums">2026</span>
            <span className="text-[11px] text-subtle">Khusus Angkatan 2026</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            id="self-faculty-label"
            htmlFor="self-faculty"
            className="block font-mono text-[11px] uppercase tracking-wider text-muted"
          >
            Fakultas / Sekolah (Bisa Diubah)
          </label>
          <CustomSelect
            id="self-faculty"
            ariaLabelledBy="self-faculty-label"
            value={faculty}
            options={facultyOptions}
            onChange={handleFacultyChange}
            menuMinWidth={300}
            size="md"
          />
        </div>

        <div className="space-y-1.5">
          <label id="self-major-label" htmlFor="self-major" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
            Program Studi (Bisa Diubah)
          </label>
          <CustomSelect
            id="self-major"
            ariaLabelledBy="self-major-label"
            value={major}
            options={majorOptions}
            onChange={setMajor}
            menuMinWidth={260}
            size="md"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="self-quote" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
          Kutipan Spotlight
        </label>
        <input
          id="self-quote"
          type="text"
          maxLength={180}
          value={quote}
          onChange={(e) => setQuote(e.target.value)}
          placeholder="Kutipan singkat yang tampil di sisi kanan spotlight..."
          className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="self-bio" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
          Bio Singkat
        </label>
        <textarea
          id="self-bio"
          rows={3}
          maxLength={420}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-xl bg-canvas border border-hairline px-3.5 py-2.5 text-sm text-ink focus:border-ink focus:outline-none resize-none"
        />
      </div>

      {/* Kustomisasi Display Anggota: Warna Solid, Foto Potret, & Foto Background */}
      <div className="space-y-4 pt-2 border-t border-hairline">
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Kustomisasi Display Spotlight (/anggota)
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {MEMBER_BG_COLOR_PRESETS.map((preset) => (
            <button
              key={preset.hex}
              type="button"
              onClick={() => setBgColor(preset.hex)}
              aria-label={`Pilih warna ${preset.label}`}
              title={`${preset.label} (${preset.hex})`}
              className={cn(
                "pressable h-8 w-8 rounded-full border-2 transition-transform",
                bgColor.toUpperCase() === preset.hex
                  ? "border-ink scale-110"
                  : "border-white ring-1 ring-hairline"
              )}
              style={{ backgroundColor: preset.hex }}
            />
          ))}
          <label className="inline-flex items-center gap-2 ml-2 rounded-full bg-canvas border border-hairline px-3 py-1 text-xs text-muted">
            <span>Kustom</span>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value.toUpperCase())}
              className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
              aria-label="Pilih warna kustom hex"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-canvas border border-hairline p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink">Foto Potret</span>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoUrl(null)}
                  className="text-[11px] text-muted hover:text-ink underline"
                >
                  Hapus
                </button>
              )}
            </div>
            {photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt="Pratinjau potret"
                className="h-28 w-24 rounded-xl object-cover object-top border border-hairline"
              />
            )}
            <label className="pressable inline-flex items-center gap-1.5 rounded-full bg-white border border-hairline px-3.5 py-2 text-xs font-medium text-ink cursor-pointer hover:border-ink">
              <UploadIcon className="h-3.5 w-3.5" />
              {uploadingKind === "avatar" ? "Mengunggah..." : "Unggah Potret"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={uploadingKind !== null}
                onChange={(e) => void handleFileUpload(e, "avatar")}
              />
            </label>
          </div>

          <div className="rounded-2xl bg-canvas border border-hairline p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink">
                Foto Background Display
              </span>
              {bgImageUrl && (
                <button
                  type="button"
                  onClick={() => setBgImageUrl(null)}
                  className="text-[11px] text-muted hover:text-ink underline"
                >
                  Hapus
                </button>
              )}
            </div>
            {bgImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={bgImageUrl}
                alt="Pratinjau background display"
                className="h-28 w-full rounded-xl object-cover border border-hairline"
              />
            )}
            <label className="pressable inline-flex items-center gap-1.5 rounded-full bg-white border border-hairline px-3.5 py-2 text-xs font-medium text-ink cursor-pointer hover:border-ink">
              <UploadIcon className="h-3.5 w-3.5" />
              {uploadingKind === "bg" ? "Mengunggah..." : "Unggah Background"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={uploadingKind !== null}
                onChange={(e) => void handleFileUpload(e, "bg")}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Jenis Tag 1: Tag Biasa (boleh dipilih anggota sendiri) */}
      <div className="space-y-3 pt-2 border-t border-hairline">
        <div className="flex items-center gap-2">
          <TagIcon className="h-3.5 w-3.5 text-subtle" />
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Tag Biasa (Tampilan Identitas)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tagCatalog.map((tag) => {
            const active = cosmeticTags.includes(tag.slug);
            return (
              <button
                key={tag.slug}
                type="button"
                aria-pressed={active}
                onClick={() => toggleCosmeticTag(tag.slug)}
                className={cn(
                  "pressable inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-ink text-white border-ink"
                    : "bg-canvas text-muted border-hairline hover:border-ink hover:text-ink"
                )}
              >
                {active && <CheckIcon className="h-3 w-3" />}
                <span>#{tag.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Jenis Tag 2: Tag Fakultas/Sekolah & Jurusan (Otomatis sinkron dari pilihan di atas) */}
      <div className="space-y-2.5 pt-2 border-t border-hairline">
        <div className="flex items-center gap-2">
          <KeyIcon className="h-3.5 w-3.5 text-diaBlue" />
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
            Tag Fakultas / Sekolah &amp; Jurusan (Sinkron Otomatis)
          </p>
        </div>
        {accessTags.length > 0 ? (
          <MemberTagBadges
            accessTags={accessTags}
            tagCatalog={tagCatalog}
            variant="card"
          />
        ) : (
          <p className="text-xs text-subtle">
            Belum ada tag fakultas atau jurusan. Pilih Fakultas &amp; Program Studi di atas lalu klik
            Simpan Perubahan.
          </p>
        )}
      </div>

      {/* Kontak Sosial Media & Tautan Eksternal Opsional */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-hairline">
        <div className="space-y-1.5">
          <label htmlFor="self-instagram" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
            Instagram (Opsional)
          </label>
          <input
            id="self-instagram"
            type="text"
            maxLength={40}
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="username_ig (tanpa @)"
            className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="self-line-id" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
            ID LINE (Opsional)
          </label>
          <input
            id="self-line-id"
            type="text"
            maxLength={40}
            value={lineId}
            onChange={(e) => setLineId(e.target.value)}
            placeholder="Mis. idline.kamu"
            className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="self-profile-url" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
            Tautan Profil Eksternal (Opsional)
          </label>
          <input
            id="self-profile-url"
            type="url"
            value={profileUrl}
            onChange={(e) => setProfileUrl(e.target.value)}
            placeholder="https://linkedin.com/in/..."
            className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="self-profile-label" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
            Label Tombol Tautan
          </label>
          <input
            id="self-profile-label"
            type="text"
            maxLength={40}
            value={profileLabel}
            onChange={(e) => setProfileLabel(e.target.value)}
            placeholder="Mis. Portofolio / LinkedIn"
            className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving || uploadingKind !== null}
          className="pressable rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}
