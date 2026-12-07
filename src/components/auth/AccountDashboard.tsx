"use client";

import Link from "next/link";
import { useState } from "react";
import { isAdmin } from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSiteMedia } from "@/components/layout/SiteMediaProvider";
import { MemberTagBadges } from "@/components/anggota/MemberTagBadges";
import { ProfileEditorForm } from "@/components/auth/ProfileEditorForm";
import { AdminMemberManager } from "@/components/auth/AdminMemberManager";
import { EditIcon, LogoutIcon, ShieldIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

export function AccountDashboard() {
  const { loading, user, membersList, tagCatalog, logout } = useAuth();
  const { openMediaEditor } = useSiteMedia();
  const [activeTab, setActiveTab] = useState<"profil" | "admin">("profil");

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto rounded-[28px] bg-white border border-hairline p-10 text-center font-mono text-xs text-subtle">
        Memuat informasi akun...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto rounded-[28px] bg-white border border-hairline p-8 text-center space-y-4 shadow-subtle">
        <h1 className="text-2xl font-light text-ink">Belum Masuk Akun</h1>
        <p className="text-sm text-muted leading-relaxed">
          Masuk sebagai Admin atau Anggota Ikasatu ITB untuk mengelola profil, tag, dan
          konten website.
        </p>
        <div className="pt-2">
          <Link
            href="/login"
            className="pressable inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Pergi ke Halaman Masuk
          </Link>
        </div>
      </div>
    );
  }

  const adminMode = isAdmin(user);
  const selfMember = membersList.find((m) => m.id === user.memberId);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header Kartu Akun */}
      <section className="rounded-[28px] bg-white border border-hairline p-6 sm:p-8 shadow-subtle space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider",
                  adminMode
                    ? "bg-diaBlue text-white"
                    : "bg-ink text-white"
                )}
              >
                {adminMode ? <ShieldIcon className="h-3 w-3" /> : null}
                {adminMode ? "Role: Admin" : "Role: Anggota"}
              </span>
              <span className="font-mono text-xs text-subtle">{user.email}</span>
            </div>

            <h1 className="section-display text-ink">{selfMember?.name ?? user.name}</h1>

            <MemberTagBadges
              cosmeticSlugs={selfMember?.cosmeticTags ?? user.cosmeticTags}
              accessTags={selfMember?.accessTags ?? user.accessTags}
              tagCatalog={tagCatalog}
              variant="card"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/anggota"
              className="pressable rounded-full bg-canvas border border-hairline px-4 py-2 text-xs font-medium text-ink hover:border-ink"
            >
              Lihat /anggota
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="pressable inline-flex items-center gap-1.5 rounded-full border border-hairline px-4 py-2 text-xs font-medium text-muted hover:text-ink hover:border-ink"
            >
              <LogoutIcon className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>

        {/* Ringkasan Hak Akses */}
        <div className="rounded-2xl bg-canvas border border-hairline p-4 text-xs leading-relaxed text-muted">
          {adminMode ? (
            <p>
              <strong className="text-ink">Hak akses Admin:</strong> Bebas mengelola seluruh
              anggota, role akun, Tag Biasa &amp; Tag Akses Fakultas/Prodi, moderasi foto Dump,
              serta seluruh konten website.
            </p>
          ) : (
            <p>
              <strong className="text-ink">Hak akses Anggota:</strong> Mengedit profil &amp;
              background display sendiri di{" "}
              <Link href="/anggota" className="underline text-ink">
                /anggota
              </Link>
              , mengunggah &amp; mengedit foto di{" "}
              <Link href="/dump" className="underline text-ink">
                /dump
              </Link>
              , menambah prestasi (edit/hapus butuh izin Admin), serta mengelola pustaka &amp;
              pengenalan prodi sesuai Tag Akses milikmu.
            </p>
          )}

          <div className="mt-3 pt-3 border-t border-hairline flex flex-wrap gap-2">
            <Link
              href="/academic"
              className="pressable rounded-full bg-white border border-hairline px-3 py-1 text-[11px] font-medium text-ink hover:border-ink"
            >
              Pustaka &amp; Info Fakultas
            </Link>
            <Link
              href="/achievements"
              className="pressable rounded-full bg-white border border-hairline px-3 py-1 text-[11px] font-medium text-ink hover:border-ink"
            >
              Achievements
            </Link>
            <Link
              href="/dump"
              className="pressable rounded-full bg-white border border-hairline px-3 py-1 text-[11px] font-medium text-ink hover:border-ink"
            >
              Dump Foto
            </Link>
            {adminMode && (
              <>
                <button
                  type="button"
                  onClick={() => openMediaEditor("all")}
                  className="pressable inline-flex items-center gap-1 rounded-full bg-white border border-hairline px-3 py-1 text-[11px] font-medium text-ink hover:border-ink"
                >
                  <EditIcon className="h-3 w-3" />
                  Edit Foto Hero &amp; Footer
                </button>
                <Link
                  href="/dump/admin"
                  className="pressable rounded-full bg-ink px-3 py-1 text-[11px] font-medium text-white hover:bg-neutral-800"
                >
                  Moderasi Dump
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Switch Tab Profil Saya vs Panel Admin */}
      {adminMode && (
        <div className="inline-flex items-center gap-1 rounded-full bg-white border border-hairline p-1 shadow-subtle">
          <button
            type="button"
            onClick={() => setActiveTab("profil")}
            className={cn(
              "pressable rounded-full px-5 py-2 text-xs sm:text-sm font-medium transition-colors",
              activeTab === "profil"
                ? "bg-ink text-white"
                : "text-muted hover:text-ink"
            )}
          >
            Profil Saya
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("admin")}
            className={cn(
              "pressable rounded-full px-5 py-2 text-xs sm:text-sm font-medium transition-colors",
              activeTab === "admin"
                ? "bg-ink text-white"
                : "text-muted hover:text-ink"
            )}
          >
            Kelola Anggota &amp; Tag
          </button>
        </div>
      )}

      {activeTab === "admin" && adminMode ? (
        <AdminMemberManager />
      ) : (
        <ProfileEditorForm user={user} member={selfMember} />
      )}
    </div>
  );
}
