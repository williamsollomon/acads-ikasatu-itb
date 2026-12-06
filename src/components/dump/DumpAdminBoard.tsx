"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatDumpDate, type DumpPhotoStatus } from "@/lib/dump";
import { CheckIcon, CloseIcon, ShieldIcon, TrashIcon } from "@/components/ui/Icons";

interface AdminPhotoItem {
  id: string;
  status: DumpPhotoStatus;
  caption: string | null;
  width: number;
  height: number;
  reportCount: number;
  createdAt: string;
  approvedAt: string | null;
  thumbUrl: string;
  imageUrl: string;
}

type StatusTab = "menunggu" | "disetujui" | "ditolak" | "semua";

const STATUS_TABS: { id: StatusTab; label: string }[] = [
  { id: "menunggu", label: "Menunggu" },
  { id: "disetujui", label: "Disetujui" },
  { id: "ditolak", label: "Ditolak" },
  { id: "semua", label: "Semua" },
];

export function DumpAdminBoard() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<StatusTab>("menunggu");
  const [items, setItems] = useState<AdminPhotoItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchItems = useCallback(async (statusFilter: StatusTab) => {
    setLoadingItems(true);
    setBoardError(null);
    try {
      const qs = statusFilter === "semua" ? "" : `?status=${statusFilter}`;
      const res = await fetch(`/api/dump/admin/photos${qs}`, { cache: "no-store" });
      const data = (await res.json()) as {
        items?: AdminPhotoItem[];
        error?: string;
      };
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setBoardError(data.error ?? "Gagal memuat antrean moderasi.");
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setBoardError("Gagal terhubung ke server.");
    } finally {
      setLoadingItems(false);
    }
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch("/api/dump/admin/login", { cache: "no-store" });
        const data = (await res.json()) as {
          configured?: boolean;
          authenticated?: boolean;
          email?: string | null;
        };
        setConfigured(Boolean(data.configured));
        setAuthenticated(Boolean(data.authenticated));
        setAdminEmail(data.email ?? null);
      } catch {
        setBoardError("Gagal memeriksa sesi admin.");
      } finally {
        setCheckingSession(false);
      }
    };
    void checkSession();
  }, []);

  useEffect(() => {
    if (authenticated) {
      void fetchItems(tab);
    }
  }, [authenticated, tab, fetchItems]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/dump/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; email?: string; error?: string };
      if (!res.ok) {
        setLoginError(data.error ?? "Gagal masuk.");
        return;
      }
      setAuthenticated(true);
      setAdminEmail(data.email ?? email);
      setPassword("");
    } catch {
      setLoginError("Gagal menghubungi server.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/dump/admin/login", { method: "DELETE" });
    setAuthenticated(false);
    setAdminEmail(null);
    setItems([]);
  };

  const handleModerate = async (
    id: string,
    action: "approve" | "reject" | "delete",
  ) => {
    if (
      action === "delete" &&
      typeof window !== "undefined" &&
      !window.confirm("Hapus permanen foto ini beserta berkasnya di storage?")
    ) {
      return;
    }

    setBusyId(id);
    setBoardError(null);
    try {
      const res = await fetch("/api/dump/admin/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBoardError(data.error ?? "Aksi moderasi gagal.");
        return;
      }
      await fetchItems(tab);
    } catch {
      setBoardError("Gagal terhubung ke server.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#171614] pt-28 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E5E0D5]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#7A756B]">
              MODERASI DUMP • ADMIN
            </p>
            <h1 className="mt-1 font-dump-display text-5xl sm:text-6xl leading-none text-[#171614]">
              Antrean Foto
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/dump"
              className="pressable rounded-full bg-white border border-[#DFD9CC] px-4 py-2 text-xs font-medium text-[#171614] hover:border-[#171614]"
            >
              Kembali ke Kanvas
            </Link>
            {authenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="pressable rounded-full bg-[#171614] px-4 py-2 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29]"
              >
                Keluar
              </button>
            )}
          </div>
        </div>

        {checkingSession ? (
          <div className="rounded-2xl bg-white border border-[#E5E0D5] p-8 text-center font-mono text-xs text-[#7A756B]">
            Memeriksa sesi admin...
          </div>
        ) : !configured ? (
          <div className="rounded-2xl bg-white border border-[#E5E0D5] p-6 sm:p-8 space-y-3">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[#C96442]">
              <ShieldIcon className="h-4 w-4" />
              Supabase Belum Dikonfigurasi
            </div>
            <p className="text-sm leading-relaxed text-[#4F4B44]">
              Untuk mengaktifkan login admin dan moderasi foto:
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-[#4F4B44]">
              <li>
                Jalankan file <code className="font-mono text-[#171614]">supabase/schema.sql</code>{" "}
                di Supabase SQL Editor.
              </li>
              <li>Buat akun admin di Supabase Authentication (Users).</li>
              <li>
                Isi <code className="font-mono text-[#171614]">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
                <code className="font-mono text-[#171614]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, dan{" "}
                <code className="font-mono text-[#171614]">SUPABASE_SERVICE_ROLE_KEY</code> di{" "}
                <code className="font-mono text-[#171614]">.env.local</code>.
              </li>
            </ol>
          </div>
        ) : !authenticated ? (
          <form
            onSubmit={handleLogin}
            className="max-w-md rounded-2xl bg-white border border-[#E5E0D5] p-6 sm:p-8 space-y-5 shadow-subtle"
          >
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7A756B]">
                MASUK PENGURUS
              </p>
              <h2 className="mt-1 font-dump-display text-3xl text-[#171614]">
                Login Admin Supabase
              </h2>
            </div>

            {loginError && (
              <div
                role="alert"
                className="rounded-xl bg-[#FAF8F4] border border-[#C96442] px-3.5 py-2.5 text-xs text-[#9B3B1E]"
              >
                {loginError}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[#6B665D]"
              >
                Email Admin
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#171614] focus:border-[#171614] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[#6B665D]"
              >
                Kata Sandi
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#DED8CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#171614] focus:border-[#171614] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="pressable w-full rounded-full bg-[#171614] py-2.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29] disabled:opacity-50"
            >
              {loggingIn ? "Memverifikasi..." : "Masuk ke Moderasi"}
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white border border-[#E5E0D5] p-1">
                {STATUS_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`pressable rounded-full px-4 py-1.5 text-xs font-medium ${
                      tab === t.id
                        ? "bg-[#171614] text-[#F5F2EB]"
                        : "text-[#5B564D] hover:text-[#171614]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {adminEmail && (
                <span className="font-mono text-xs text-[#7A756B]">
                  Masuk sebagai {adminEmail}
                </span>
              )}
            </div>

            {boardError && (
              <div
                role="alert"
                className="rounded-xl bg-white border border-[#C96442] px-4 py-3 text-sm text-[#9B3B1E]"
              >
                {boardError}
              </div>
            )}

            {loadingItems ? (
              <div className="rounded-2xl bg-white border border-[#E5E0D5] p-10 text-center font-mono text-xs text-[#7A756B]">
                Memuat daftar foto...
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E5E0D5] p-10 text-center text-sm text-[#5B564D]">
                Tidak ada foto pada status &ldquo;{tab}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col rounded-2xl bg-white border border-[#E5E0D5] overflow-hidden shadow-subtle"
                  >
                    <div className="relative aspect-[4/3] bg-[#EFECE4]">
                      {item.thumbUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.thumbUrl}
                          alt={item.caption ?? "Foto antrean moderasi"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center font-mono text-xs text-[#7A756B]">
                          Berkas telah dihapus
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-[#171614] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F5F2EB]">
                        {item.status}
                      </span>
                      {item.reportCount > 0 && (
                        <span className="absolute top-2.5 right-2.5 rounded-full bg-[#C96442] px-2.5 py-0.5 font-mono text-[10px] text-white tabular-nums">
                          {item.reportCount} laporan
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div>
                        <p className="font-mono text-[11px] text-[#7A756B]">
                          {formatDumpDate(item.createdAt)} • {item.width}x{item.height}
                        </p>
                        <p className="mt-1.5 text-sm text-[#171614]">
                          {item.caption ?? "Tanpa keterangan."}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFECE4]">
                        {item.status === "menunggu" && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleModerate(item.id, "approve")}
                              className="pressable inline-flex items-center gap-1 rounded-full bg-[#171614] px-3 py-1.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29] disabled:opacity-50"
                            >
                              <CheckIcon className="h-3.5 w-3.5" />
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleModerate(item.id, "reject")}
                              className="pressable inline-flex items-center gap-1 rounded-full bg-[#F5F2EB] border border-[#DDD7C9] px-3 py-1.5 text-xs font-medium text-[#171614] hover:border-[#171614] disabled:opacity-50"
                            >
                              <CloseIcon className="h-3.5 w-3.5" />
                              Tolak
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleModerate(item.id, "delete")}
                          className="pressable ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs text-[#9B3B1E] hover:bg-[#FAF1EE] disabled:opacity-50"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
