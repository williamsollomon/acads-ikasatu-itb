"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  faculties,
  FACULTY_PROGRAM_OPTIONS,
  getProgramOptionsForFaculty,
  type FacultyCode,
} from "@/data/faculties";
import type { MemberRoleType } from "@/data/members";
import {
  COSMETIC_TAG_TONES,
  COSMETIC_TAG_TONE_META,
  formatAccessTagLabel,
  type AccessTag,
  type AccountRole,
  type CosmeticTagTone,
} from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { CheckIcon, CloseIcon, KeyIcon, PlusIcon, TagIcon, TrashIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

const ACCOUNT_ROLE_OPTIONS: CustomSelectOption<AccountRole>[] = [
  { value: "anggota", label: "Anggota", triggerLabel: "Role: Anggota" },
  { value: "admin", label: "Admin", triggerLabel: "Role: Admin" },
];

const ROLE_TYPE_OPTIONS: CustomSelectOption<MemberRoleType>[] = [
  { value: "anggota", label: "Anggota Biasa", triggerLabel: "Peran: Anggota Biasa" },
  { value: "pj", label: "PJ Angkatan", triggerLabel: "Peran: PJ Angkatan" },
];

const TAG_TONE_SELECT_OPTIONS: CustomSelectOption<CosmeticTagTone>[] =
  COSMETIC_TAG_TONES.map((id) => {
    const meta = COSMETIC_TAG_TONE_META[id];
    return {
      value: id,
      label: meta.label,
      triggerLabel: `Warna: ${meta.label}`,
      swatchColor: meta.swatchColor,
      swatchBorder: meta.swatchBorder,
    };
  });

export function AdminMemberManager() {
  const {
    membersList,
    tagCatalog,
    adminUpdateMember,
    adminCreateMember,
    adminDeleteMember,
    adminAddCosmeticTag,
  } = useAuth();

  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    membersList[0]?.id ?? "",
  );
  const selectedMember =
    membersList.find((m) => m.id === selectedMemberId) ?? membersList[0];

  // Form edit anggota terpilih
  const [name, setName] = useState("");
  const [faculty, setFaculty] = useState<FacultyCode>("STEI-K");
  const [major, setMajor] = useState("");
  const [roleType, setRoleType] = useState<MemberRoleType>("anggota");
  const [accountRole, setAccountRole] = useState<AccountRole>("anggota");
  const [instagram, setInstagram] = useState("");
  const [lineId, setLineId] = useState("");
  const [cosmeticTags, setCosmeticTags] = useState<string[]>([]);
  const [accessTags, setAccessTags] = useState<AccessTag[]>([]);

  // Builder tambah access tag
  const [newAccessFaculty, setNewAccessFaculty] = useState<FacultyCode>("STEI-K");
  const [newAccessMajor, setNewAccessMajor] = useState("");

  // Form tambah tag biasa baru
  const [newTagLabel, setNewTagLabel] = useState("");
  const [newTagTone, setNewTagTone] = useState<CosmeticTagTone>("stone");

  // Modal tambah anggota baru oleh admin
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newFaculty, setNewFaculty] = useState<FacultyCode>("STEI-K");
  const [newMajor, setNewMajor] = useState<string>(
    () => getProgramOptionsForFaculty("STEI-K")[0] ?? "Teknik Informatika",
  );
  const [newAccountRole, setNewAccountRole] = useState<AccountRole>("anggota");
  const [newRoleType, setNewRoleType] = useState<MemberRoleType>("anggota");

  const facultyOptions = useMemo<CustomSelectOption<FacultyCode>[]>(
    () =>
      faculties.map((fac) => ({
        value: fac.code,
        badge: fac.code,
        label: fac.fullName,
        triggerLabel: fac.code,
      })),
    [],
  );

  const editMajorOptions = useMemo<CustomSelectOption<string>[]>(() => {
    const base = getProgramOptionsForFaculty(faculty);
    const all = major && !base.includes(major) ? [major, ...base] : base;
    return all.map((prog) => ({ value: prog, label: prog }));
  }, [faculty, major]);

  const newMajorOptions = useMemo<CustomSelectOption<string>[]>(
    () =>
      getProgramOptionsForFaculty(newFaculty).map((prog) => ({
        value: prog,
        label: prog,
      })),
    [newFaculty],
  );

  const accessMajorOptions = useMemo<CustomSelectOption<string>[]>(
    () => [
      { value: "", label: "Semua Prodi (Hanya Fakultas)" },
      ...FACULTY_PROGRAM_OPTIONS[newAccessFaculty].map((prog) => ({
        value: prog,
        label: prog,
      })),
    ],
    [newAccessFaculty],
  );

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (!selectedMember) return;
    setSelectedMemberId(selectedMember.id);
    setName(selectedMember.name);
    setFaculty(selectedMember.faculty);
    setMajor(selectedMember.major);
    setRoleType(selectedMember.roleType);
    setAccountRole(selectedMember.accountRole ?? "anggota");
    setInstagram(selectedMember.instagram ?? "");
    setLineId(selectedMember.lineId ?? "");
    setCosmeticTags(selectedMember.cosmeticTags ?? []);
    setAccessTags(selectedMember.accessTags ?? []);
  }, [selectedMember]);

  function toggleCosmetic(slug: string) {
    setCosmeticTags((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  }

  function addAccessTag() {
    const cleanMajor = newAccessMajor.trim() || null;
    const exists = accessTags.some(
      (t) =>
        t.faculty === newAccessFaculty &&
        (t.major ?? null) === cleanMajor,
    );
    if (exists) return;
    setAccessTags((prev) => [
      ...prev,
      { faculty: newAccessFaculty, major: cleanMajor },
    ]);
    setNewAccessMajor("");
  }

  function removeAccessTag(index: number) {
    setAccessTags((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSaveMember(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedMember) return;
    setFeedback(null);
    setBusy(true);
    try {
      const res = await adminUpdateMember(selectedMember.id, {
        name,
        year: 2026,
        faculty,
        major,
        roleType,
        accountRole,
        instagram: instagram.trim() || null,
        lineId: lineId.trim() || null,
        cosmeticTags,
        accessTags,
      });
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Gagal memperbarui anggota." });
        return;
      }
      setFeedback({
        type: "ok",
        text: `Data, peran, dan tag akses untuk "${name}" berhasil disimpan.`,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleAddTag(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      const res = await adminAddCosmeticTag(newTagLabel, newTagTone);
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Gagal menambah tag." });
        return;
      }
      setNewTagLabel("");
      setFeedback({ type: "ok", text: "Tag biasa baru ditambahkan ke katalog." });
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateMember(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      const res = await adminCreateMember({
        name: newName,
        email: newEmail,
        password: newPassword,
        year: 2026,
        faculty: newFaculty,
        major: newMajor,
        accountRole: newAccountRole,
        roleType: newRoleType,
        cosmeticTags: [],
        accessTags: [{ faculty: newFaculty, major: newMajor.trim() || null }],
      });
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Gagal menambah anggota." });
        return;
      }
      setCreateOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewMajor("");
      setFeedback({ type: "ok", text: "Anggota baru berhasil ditambahkan." });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteSelected() {
    if (!selectedMember) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Hapus profil anggota "${selectedMember.name}"?`)
    ) {
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await adminDeleteMember(selectedMember.id);
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Gagal menghapus anggota." });
        return;
      }
      setFeedback({ type: "ok", text: "Profil anggota dihapus." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Bar Atas Admin */}
      <div className="rounded-[24px] bg-white border border-hairline p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-subtle">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-diaBlue">
            PANEL ADMIN &bull; KONTROL PENUH
          </p>
          <h2 className="mt-1 text-xl font-light text-ink">
            Kelola Anggota, Role Akun, &amp; Tag Akses
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dump/admin"
            className="pressable rounded-full bg-canvas border border-hairline px-4 py-2 text-xs font-medium text-ink hover:border-ink"
          >
            Moderasi Foto Dump
          </Link>
          <button
            type="button"
            onClick={() => setCreateOpen((prev) => !prev)}
            className="pressable inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            Tambah Anggota
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "rounded-2xl border px-4 py-3 text-xs sm:text-sm",
            feedback.type === "error"
              ? "bg-white border-[#C96442] text-[#9B3B1E]"
              : "bg-white border-ink text-ink"
          )}
        >
          {feedback.text}
        </div>
      )}

      {/* Form Tambah Anggota Baru */}
      {createOpen && (
        <form
          onSubmit={handleCreateMember}
          className="rounded-[24px] bg-white border border-ink p-6 space-y-4 shadow-subtle"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-medium text-ink">Buat Akun Anggota Baru</h3>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="text-xs text-muted hover:text-ink"
            >
              Tutup
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Nama lengkap"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="h-10 rounded-xl bg-canvas border border-hairline px-3 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="h-10 rounded-xl bg-canvas border border-hairline px-3 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Kata sandi (min 6)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10 rounded-xl bg-canvas border border-hairline px-3 text-sm"
            />
            <CustomSelect
              ariaLabel="Fakultas anggota baru"
              value={newFaculty}
              options={facultyOptions}
              onChange={(nextFac) => {
                setNewFaculty(nextFac);
                setNewMajor(getProgramOptionsForFaculty(nextFac)[0] ?? "");
              }}
              menuMinWidth={260}
              size="sm"
              triggerClassName="h-10 rounded-xl"
            />
            <CustomSelect
              ariaLabel="Program studi anggota baru"
              value={newMajor}
              options={newMajorOptions}
              onChange={setNewMajor}
              menuMinWidth={240}
              size="sm"
              triggerClassName="h-10 rounded-xl"
            />
            <CustomSelect
              ariaLabel="Role akun baru"
              value={newAccountRole}
              options={ACCOUNT_ROLE_OPTIONS}
              onChange={setNewAccountRole}
              size="sm"
              triggerClassName="h-10 rounded-xl"
            />
            <CustomSelect
              ariaLabel="Peran angkatan baru"
              value={newRoleType}
              options={ROLE_TYPE_OPTIONS}
              onChange={setNewRoleType}
              size="sm"
              triggerClassName="h-10 rounded-xl"
            />
            <button
              type="submit"
              disabled={busy}
              className="pressable h-10 rounded-full bg-ink text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              Simpan Anggota Baru
            </button>
          </div>
        </form>
      )}

      {/* Grid Pemilih Anggota & Form Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-[24px] bg-white border border-hairline p-4 space-y-2 shadow-subtle">
            <p className="font-mono text-[11px] uppercase tracking-wider text-subtle px-2 pb-1">
              Daftar Anggota ({membersList.length})
            </p>
            <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
              {membersList.map((m) => {
                const active = selectedMember?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMemberId(m.id)}
                    className={cn(
                      "pressable w-full text-left rounded-2xl px-3.5 py-2.5 border transition-colors",
                      active
                        ? "bg-ink text-white border-ink"
                        : "bg-canvas text-ink border-hairline hover:border-neutral-300"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium truncate">{m.name}</span>
                      <span
                        className={cn(
                          "font-mono text-[10px] uppercase shrink-0",
                          active ? "text-white/75" : "text-subtle"
                        )}
                      >
                        {m.accountRole === "admin" ? "ADMIN" : m.faculty}
                      </span>
                    </div>
                    <p
                      className={cn(
                        "mt-0.5 text-[11px] truncate",
                        active ? "text-white/70" : "text-muted"
                      )}
                    >
                      {m.major} &middot; 2026
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Panel Tambah Tag Biasa Baru */}
          <form
            onSubmit={handleAddTag}
            className="rounded-[24px] bg-white border border-hairline p-4 space-y-3 shadow-subtle"
          >
            <div className="flex items-center gap-1.5">
              <TagIcon className="h-3.5 w-3.5 text-subtle" />
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Tambah Tag Biasa ke Katalog
              </p>
            </div>
            <input
              type="text"
              required
              maxLength={32}
              value={newTagLabel}
              onChange={(e) => setNewTagLabel(e.target.value)}
              placeholder="Mis. tukang begadang"
              className="h-10 w-full rounded-xl bg-canvas border border-hairline px-3 text-xs text-ink focus:border-ink focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <CustomSelect
                  ariaLabel="Pilih warna tag biasa"
                  value={newTagTone}
                  options={TAG_TONE_SELECT_OPTIONS}
                  onChange={setNewTagTone}
                  size="sm"
                  menuMinWidth={210}
                  triggerClassName="h-10 rounded-xl bg-canvas"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="pressable h-10 shrink-0 rounded-full bg-ink px-4 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                Tambah Tag
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-subtle">
              <span>Pratinjau:</span>
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-medium tracking-wide",
                  COSMETIC_TAG_TONE_META[newTagTone]?.badgeClass ??
                    COSMETIC_TAG_TONE_META.stone.badgeClass
                )}
              >
                #{newTagLabel.trim().toLowerCase() || "pratinjau-tag"}
              </span>
            </div>
          </form>
        </div>

        {/* Editor Anggota Terpilih */}
        {selectedMember && (
          <form
            onSubmit={handleSaveMember}
            className="lg:col-span-8 rounded-[28px] bg-white border border-hairline p-6 sm:p-7 shadow-subtle space-y-6"
          >
            <div className="flex items-center justify-between gap-3 border-b border-hairline pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                  SUNGTING ANGGOTA TERPILIH
                </p>
                <h3 className="mt-1 text-lg font-medium text-ink">{selectedMember.name}</h3>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDeleteSelected()}
                className="pressable inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-[#9B3B1E] hover:bg-canvas"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                Hapus
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1 sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Nama
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Fakultas
                </label>
                <CustomSelect
                  ariaLabel="Edit fakultas anggota"
                  value={faculty}
                  options={facultyOptions}
                  onChange={(nextFac) => {
                    setFaculty(nextFac);
                    const progs = getProgramOptionsForFaculty(nextFac);
                    if (!progs.includes(major)) {
                      setMajor(progs[0] ?? "");
                    }
                  }}
                  menuMinWidth={260}
                  size="sm"
                  triggerClassName="h-10 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Program Studi
                </label>
                <CustomSelect
                  ariaLabel="Edit program studi anggota"
                  value={major}
                  options={editMajorOptions}
                  onChange={setMajor}
                  menuMinWidth={240}
                  size="sm"
                  triggerClassName="h-10 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Role Akun
                </label>
                <CustomSelect
                  ariaLabel="Edit role akun"
                  value={accountRole}
                  options={ACCOUNT_ROLE_OPTIONS}
                  onChange={setAccountRole}
                  size="sm"
                  triggerClassName="h-10 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Peran Angkatan
                </label>
                <CustomSelect
                  ariaLabel="Edit peran angkatan"
                  value={roleType}
                  options={ROLE_TYPE_OPTIONS}
                  onChange={setRoleType}
                  size="sm"
                  triggerClassName="h-10 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Instagram (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="username tanpa @"
                  className="h-10 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  ID LINE (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={lineId}
                  onChange={(e) => setLineId(e.target.value)}
                  placeholder="ID LINE"
                  className="h-10 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm"
                />
              </div>
            </div>

            {/* Tag Biasa */}
            <div className="space-y-2.5 pt-2 border-t border-hairline">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Tag Biasa (Tampilan)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {tagCatalog.map((tag) => {
                  const active = cosmeticTags.includes(tag.slug);
                  return (
                    <button
                      key={tag.slug}
                      type="button"
                      onClick={() => toggleCosmetic(tag.slug)}
                      className={cn(
                        "pressable inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium",
                        active
                          ? "bg-ink text-white border-ink"
                          : "bg-canvas text-muted border-hairline hover:border-ink"
                      )}
                    >
                      {active && <CheckIcon className="h-3 w-3" />}
                      #{tag.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Builder Tag Akses Fakultas / Prodi */}
            <div className="space-y-3 pt-2 border-t border-hairline">
              <div className="flex items-center gap-1.5">
                <KeyIcon className="h-3.5 w-3.5 text-diaBlue" />
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Tag Akses Fakultas / Prodi (Hak Edit Pustaka &amp; Info Jurusan)
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {accessTags.map((tag, idx) => (
                  <span
                    key={`${tag.faculty}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-canvas border border-hairline px-2.5 py-1 text-xs font-medium text-ink"
                  >
                    <span className="rounded-full bg-[#F1F3F7] border border-[#DCE1EA] px-2 py-0.5 font-mono text-[10px] font-medium text-[#334155]">
                      {tag.faculty}
                    </span>
                    {tag.major ? (
                      <span className="rounded-full bg-[#F2F4F2] border border-[#DCE2DE] px-2 py-0.5 text-[10px] font-medium text-[#3B4B44]">
                        {tag.major}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => removeAccessTag(idx)}
                      aria-label={`Hapus tag ${formatAccessTagLabel(tag)}`}
                      className="ml-0.5 text-subtle hover:text-ink"
                    >
                      <CloseIcon className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {accessTags.length === 0 && (
                  <span className="text-xs text-subtle">Belum ada tag fakultas / jurusan.</span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="sm:w-36">
                  <CustomSelect
                    ariaLabel="Pilih fakultas untuk tag akses"
                    value={newAccessFaculty}
                    options={facultyOptions}
                    onChange={(nextFac) => {
                      setNewAccessFaculty(nextFac);
                      setNewAccessMajor("");
                    }}
                    menuMinWidth={260}
                    size="sm"
                    triggerClassName="h-10 rounded-xl"
                  />
                </div>
                <div className="flex-1">
                  <CustomSelect
                    ariaLabel="Pilih program studi untuk tag akses"
                    value={newAccessMajor}
                    options={accessMajorOptions}
                    onChange={setNewAccessMajor}
                    menuMinWidth={240}
                    size="sm"
                    triggerClassName="h-10 rounded-xl"
                  />
                </div>
                <button
                  type="button"
                  onClick={addAccessTag}
                  className="pressable h-10 rounded-full bg-canvas border border-hairline px-4 text-xs font-medium text-ink hover:border-ink shrink-0"
                >
                  + Tambah Akses
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={busy}
                className="pressable rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                {busy ? "Menyimpan..." : "Simpan Data Anggota"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
