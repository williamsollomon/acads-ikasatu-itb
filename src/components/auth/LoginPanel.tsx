"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  faculties,
  getProgramOptionsForFaculty,
  type FacultyCode,
} from "@/data/faculties";
import type { AccountRole } from "@/lib/auth";
import { DEMO_INVITE_CODE } from "@/lib/demoStore";
import { useAuth } from "@/components/auth/AuthProvider";
import { CustomSelect, type CustomSelectOption } from "@/components/ui/CustomSelect";
import { KeyIcon, ShieldIcon, UserIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

type AuthModeTab = "login" | "register";

export function LoginPanel() {
  const router = useRouter();
  const { configured, user, login, register, logout } = useAuth();

  const [selectedAccountType, setSelectedAccountType] =
    useState<AccountRole>("anggota");
  const [tab, setTab] = useState<AuthModeTab>("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [inviteCode, setInviteCode] = useState("");
  const [name, setName] = useState("");
  const [faculty, setFaculty] = useState<FacultyCode>("STEI-K");
  const [major, setMajor] = useState<string>(
    () => getProgramOptionsForFaculty("STEI-K")[0] ?? "Teknik Informatika",
  );
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const facultyOptions = useMemo<CustomSelectOption<FacultyCode>[]>(
    () =>
      faculties.map((fac) => ({
        value: fac.code,
        badge: fac.code,
        label: fac.fullName,
        triggerLabel: fac.fullName,
        highlightDot: fac.hasCourseMaterials,
      })),
    [],
  );

  const majorOptions = useMemo<CustomSelectOption<string>[]>(
    () =>
      getProgramOptionsForFaculty(faculty).map((prog) => ({
        value: prog,
        label: prog,
      })),
    [faculty],
  );

  function handleFacultyChange(nextFaculty: FacultyCode) {
    setFaculty(nextFaculty);
    const programs = getProgramOptionsForFaculty(nextFaculty);
    setMajor(programs[0] ?? "");
  }

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function selectAccountType(type: AccountRole) {
    setSelectedAccountType(type);
    setError(null);
    if (type === "admin") {
      setTab("login");
    }
  }

  async function handleLoginSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await login(loginEmail, loginPassword, selectedAccountType);
      if (!res.ok) {
        setError(res.error ?? "Gagal masuk.");
        return;
      }
      router.push("/profil");
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await register({
        inviteCode,
        name,
        year: 2026,
        faculty,
        major,
        email: regEmail,
        password: regPassword,
      });
      if (!res.ok) {
        setError(res.error ?? "Pendaftaran gagal.");
        return;
      }
      router.push("/profil");
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoQuickLogin(
    demoEmail: string,
    demoPassword: string,
    expectedRole: AccountRole,
  ) {
    setError(null);
    setBusy(true);
    try {
      const res = await login(demoEmail, demoPassword, expectedRole);
      if (!res.ok) {
        setError(res.error ?? "Gagal login simulasi.");
        return;
      }
      router.push("/profil");
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return (
      <div className="max-w-lg mx-auto rounded-[28px] bg-white border border-hairline p-6 sm:p-8 shadow-subtle space-y-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-canvas border border-hairline text-ink">
            <UserIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-subtle">
              SESI AKTIF &bull; {user.role === "admin" ? "ADMIN" : "ANGGOTA"}
            </p>
            <h1 className="text-xl font-medium text-ink">{user.name}</h1>
          </div>
        </div>
        <p className="text-sm text-muted leading-relaxed">
          Kamu sudah masuk menggunakan akun <strong className="text-ink">{user.email}</strong>.
          Kelola profil, tag, dan hak aksesmu lewat halaman Akun.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <Link
            href="/profil"
            className="pressable rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Buka Halaman Profil
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="pressable rounded-full bg-canvas border border-hairline px-5 py-2.5 text-sm font-medium text-ink hover:border-ink"
          >
            Keluar
          </button>
        </div>
      </div>
    );
  }

  const isAdminSelected = selectedAccountType === "admin";
  const activeTab: AuthModeTab = isAdminSelected ? "login" : tab;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="text-center space-y-3">
        <span className="font-mono text-xs uppercase tracking-widest text-subtle block">
          PORTAL AKUN IKASATU ITB
        </span>
        <h1 className="section-display text-ink">Masuk atau Daftar</h1>
      </div>

      {/* Pemilih Tipe Akun (Admin vs Anggota Ikasatu ITB) */}
      <div className="rounded-[24px] bg-white border border-hairline p-4 sm:p-5 shadow-subtle space-y-3">
        <p className="font-mono text-[11px] uppercase tracking-wider text-subtle text-center">
          Pilih Jenis Akun
        </p>
        <div
          role="tablist"
          aria-label="Pilih jenis akun"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isAdminSelected}
            onClick={() => selectAccountType("admin")}
            className={cn(
              "pressable flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium border transition-colors",
              isAdminSelected
                ? "bg-ink text-white border-ink"
                : "bg-canvas text-ink border-hairline hover:border-ink"
            )}
          >
            <ShieldIcon className="h-4 w-4 shrink-0" />
            <span>Masuk sebagai Admin</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isAdminSelected}
            onClick={() => selectAccountType("anggota")}
            className={cn(
              "pressable flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium border transition-colors",
              !isAdminSelected
                ? "bg-ink text-white border-ink"
                : "bg-canvas text-ink border-hairline hover:border-ink"
            )}
          >
            <KeyIcon
              className={cn(
                "h-4 w-4 shrink-0",
                !isAdminSelected ? "text-diaSky" : "text-diaBlue"
              )}
            />
            <span>Masuk sebagai Anggota Ikasatu ITB</span>
          </button>
        </div>
      </div>

      {/* Card Form di Bawah Pilihan Jenis Akun */}
      <div className="rounded-[28px] bg-white border border-hairline p-6 sm:p-8 shadow-subtle space-y-6">
        {isAdminSelected ? (
          <div className="border-b border-hairline pb-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-diaBlue">
              LOGIN ADMIN
            </p>
            <p className="mt-1 text-xs sm:text-sm text-muted">
              Khusus akun pengurus Admin yang sudah terdaftar.
            </p>
          </div>
        ) : (
          <div
            role="tablist"
            aria-label="Pilih mode autentikasi anggota"
            className="grid grid-cols-2 gap-1 rounded-full bg-canvas border border-hairline p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "login"}
              onClick={() => {
                setTab("login");
                setError(null);
              }}
              className={cn(
                "pressable rounded-full py-2 text-xs sm:text-sm font-medium transition-colors",
                activeTab === "login" ? "bg-ink text-white" : "text-muted hover:text-ink"
              )}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "register"}
              onClick={() => {
                setTab("register");
                setError(null);
              }}
              className={cn(
                "pressable rounded-full py-2 text-xs sm:text-sm font-medium transition-colors",
                activeTab === "register" ? "bg-ink text-white" : "text-muted hover:text-ink"
              )}
            >
              Daftar Anggota
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-canvas border border-[#C96442] px-4 py-3 text-xs sm:text-sm text-[#9B3B1E]"
          >
            {error}
          </div>
        )}

        {activeTab === "login" ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-mono uppercase tracking-wider text-muted"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={
                  isAdminSelected
                    ? "admin@ikasatu.itb.ac.id"
                    : "nama@mahasiswa.itb.ac.id"
                }
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-mono uppercase tracking-wider text-muted"
              >
                Kata Sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="pressable w-full h-11 rounded-full bg-ink text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {busy
                ? "Memproses..."
                : isAdminSelected
                ? "Masuk sebagai Admin"
                : "Masuk sebagai Anggota"}
            </button>

            {!configured && (
              <div className="pt-2 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <span className="font-mono text-[11px] text-subtle">
                  Mode simulasi lokal (.env.local kosong)
                </span>
                {isAdminSelected ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleDemoQuickLogin(
                        "admin@ikasatu.demo",
                        "admin123",
                        "admin",
                      )
                    }
                    className="pressable rounded-full bg-canvas border border-hairline px-4 py-2 text-xs font-medium text-ink hover:border-ink disabled:opacity-50"
                  >
                    Coba Cepat Admin (Demo)
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleDemoQuickLogin(
                        "anggota@ikasatu.demo",
                        "anggota123",
                        "anggota",
                      )
                    }
                    className="pressable rounded-full bg-canvas border border-hairline px-4 py-2 text-xs font-medium text-ink hover:border-ink disabled:opacity-50"
                  >
                    Coba Cepat Anggota STEI-K (Demo)
                  </button>
                )}
              </div>
            )}
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reg-invite"
                className="block text-xs font-mono uppercase tracking-wider text-muted"
              >
                Kode Undangan Ikasatu
              </label>
              <input
                id="reg-invite"
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder={
                  configured
                    ? "Masukkan kode undangan dari pengurus"
                    : `Contoh simulasi: ${DEMO_INVITE_CODE}`
                }
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink placeholder:text-subtle focus:border-ink focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-name"
                className="block text-xs font-mono uppercase tracking-wider text-muted"
              >
                Nama Lengkap
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  id="reg-faculty-label"
                  htmlFor="reg-faculty"
                  className="block text-xs font-mono uppercase tracking-wider text-muted"
                >
                  Fakultas / Sekolah
                </label>
                <CustomSelect
                  id="reg-faculty"
                  ariaLabelledBy="reg-faculty-label"
                  value={faculty}
                  options={facultyOptions}
                  onChange={handleFacultyChange}
                  menuMinWidth={300}
                  size="md"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  id="reg-major-label"
                  htmlFor="reg-major"
                  className="block text-xs font-mono uppercase tracking-wider text-muted"
                >
                  Program Studi
                </label>
                <CustomSelect
                  id="reg-major"
                  ariaLabelledBy="reg-major-label"
                  value={major}
                  options={majorOptions}
                  onChange={setMajor}
                  placeholder="Pilih program studi..."
                  menuMinWidth={260}
                  size="md"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-email"
                className="block text-xs font-mono uppercase tracking-wider text-muted"
              >
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-password"
                className="block text-xs font-mono uppercase tracking-wider text-muted"
              >
                Kata Sandi
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <p className="text-xs text-muted leading-relaxed">
              Akun baru otomatis berstatus <strong className="text-ink">Anggota</strong>. Tag
              Fakultas/Sekolah dan Program Studi otomatis tersinkron dengan pilihanmu di atas,
              dan prodi tetap dapat diubah nanti di halaman <strong className="text-ink">Profil</strong>.
            </p>

            <button
              type="submit"
              disabled={busy}
              className="pressable w-full h-11 rounded-full bg-ink text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {busy ? "Mendaftarkan..." : "Daftar & Masuk"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
