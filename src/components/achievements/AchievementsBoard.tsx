"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AchievementItem } from "@/data/achievements";
import { siteConfig } from "@/data/site";
import { filterAndGroupAchievements } from "@/lib/achievements";
import {
  canAddAchievement,
  canMutateAchievementDirectly,
  isAdmin,
} from "@/lib/auth";
import {
  applyAchievementChangeRequest,
  loadDemoAchievementRequests,
  loadDemoAchievements,
  saveDemoAchievementRequests,
  saveDemoAchievements,
  type AchievementChangeRequest,
  type AchievementProposedPatch,
} from "@/lib/contentStore";
import { useAuth } from "@/components/auth/AuthProvider";
import { AchievementCard } from "@/components/achievements/AchievementCard";
import {
  AchievementFormModal,
  AchievementRequestModal,
  AdminAchievementRequestsPanel,
} from "@/components/achievements/AchievementModals";
import { CloseIcon, PlusIcon, SearchIcon, ShieldIcon, TrophyIcon } from "@/components/ui/Icons";

export interface AchievementsBoardProps {
  items: readonly AchievementItem[];
}

export function AchievementsBoard({ items: seedItems }: AchievementsBoardProps) {
  const { configured, user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [items, setItems] = useState<AchievementItem[]>(() => [...seedItems]);
  const [requests, setRequests] = useState<AchievementChangeRequest[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AchievementItem | null>(null);
  const [requestTarget, setRequestTarget] = useState<AchievementItem | null>(null);
  const [showRequestsPanel, setShowRequestsPanel] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadAchievementsData = useCallback(async () => {
    if (!configured) {
      setItems(loadDemoAchievements());
      setRequests(loadDemoAchievementRequests());
      return;
    }

    try {
      const res = await fetch("/api/achievements", { cache: "no-store" });
      const data = (await res.json()) as {
        configured?: boolean;
        items?: AchievementItem[];
        requests?: AchievementChangeRequest[];
      };
      if (res.ok && data.configured) {
        if (Array.isArray(data.items) && data.items.length > 0) {
          setItems(data.items);
        }
        if (Array.isArray(data.requests)) {
          setRequests(data.requests);
        }
      }
    } catch {
      // Pertahankan state terakhir jika offline
    }
  }, [configured]);

  useEffect(() => {
    void loadAchievementsData();
  }, [loadAchievementsData]);

  const yearGroups = useMemo(
    () => filterAndGroupAchievements(items, searchQuery),
    [items, searchQuery],
  );

  const hasExampleItems = useMemo(
    () => items.some((item) => item.isExample),
    [items],
  );

  const canAdd = canAddAchievement(user);
  const canDirectMutate = canMutateAchievementDirectly(user);
  const adminMode = isAdmin(user);
  const pendingRequestCount = useMemo(
    () => requests.filter((r) => r.status === "menunggu").length,
    [requests],
  );

  const trimmedQuery = searchQuery.trim();

  async function handleSaveAchievement(
    payload: Omit<AchievementItem, "id">,
    editId?: string,
  ): Promise<{ ok: boolean; error?: string }> {
    if (!configured) {
      const current = loadDemoAchievements();
      if (editId) {
        if (!canDirectMutate) {
          return { ok: false, error: "Hanya admin yang dapat mengedit langsung." };
        }
        const next = current.map((item) =>
          item.id === editId ? { ...item, ...payload } : item,
        );
        saveDemoAchievements(next);
        setItems(next);
        setStatusNotice(`Prestasi "${payload.title}" berhasil diperbarui.`);
        return { ok: true };
      }

      const created: AchievementItem = {
        id: `ach-${Date.now().toString(36)}`,
        ...payload,
      };
      const next = [created, ...current];
      saveDemoAchievements(next);
      setItems(next);
      setStatusNotice(`Prestasi "${payload.title}" berhasil ditambahkan.`);
      return { ok: true };
    }

    const res = await fetch("/api/achievements", {
      method: editId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editId ? { id: editId, ...payload } : payload),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Gagal menyimpan prestasi." };
    }
    await loadAchievementsData();
    setStatusNotice(
      editId ? "Prestasi diperbarui." : "Prestasi baru berhasil ditambahkan.",
    );
    return { ok: true };
  }

  async function handleDirectDelete(item: AchievementItem) {
    if (!canDirectMutate) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Hapus pencapaian "${item.title}"?`)
    ) {
      return;
    }

    if (!configured) {
      const next = loadDemoAchievements().filter((a) => a.id !== item.id);
      saveDemoAchievements(next);
      setItems(next);
      setStatusNotice(`Prestasi "${item.title}" telah dihapus.`);
      return;
    }

    const res = await fetch(
      `/api/achievements?id=${encodeURIComponent(item.id)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      await loadAchievementsData();
      setStatusNotice(`Prestasi "${item.title}" telah dihapus.`);
    }
  }

  async function handleSubmitChangeRequest(input: {
    achievementId: string;
    achievementTitle: string;
    actionType: "edit" | "delete";
    reason: string;
    proposedPatch?: AchievementProposedPatch;
  }): Promise<{ ok: boolean; error?: string }> {
    if (!user) return { ok: false, error: "Silakan masuk terlebih dahulu." };

    if (!configured) {
      const nextReq: AchievementChangeRequest = {
        id: `req-${Date.now().toString(36)}`,
        achievementId: input.achievementId,
        achievementTitle: input.achievementTitle,
        requestedByUserId: user.id,
        requestedByName: user.name,
        actionType: input.actionType,
        reason: input.reason,
        proposedPatch: input.proposedPatch,
        status: "menunggu",
        createdAt: new Date().toISOString(),
      };
      const next = [nextReq, ...loadDemoAchievementRequests()];
      saveDemoAchievementRequests(next);
      setRequests(next);
      setStatusNotice(
        `Pengajuan ${input.actionType === "delete" ? "hapus" : "edit"} untuk "${input.achievementTitle}" dikirim ke Admin.`,
      );
      return { ok: true };
    }

    const res = await fetch("/api/achievements/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      return { ok: false, error: json.error ?? "Gagal mengirim pengajuan." };
    }
    await loadAchievementsData();
    setStatusNotice("Pengajuan perubahan dikirim ke antrean persetujuan Admin.");
    return { ok: true };
  }

  async function handleAdminDecision(
    requestId: string,
    decision: "approve" | "reject",
  ) {
    if (!adminMode) return;

    if (!configured) {
      const currentReqs = loadDemoAchievementRequests();
      const targetReq = currentReqs.find((r) => r.id === requestId);
      if (!targetReq) return;

      if (decision === "approve") {
        const updatedItems = applyAchievementChangeRequest(
          loadDemoAchievements(),
          targetReq,
        );
        saveDemoAchievements(updatedItems);
        setItems(updatedItems);
      }

      const nextStatus = decision === "approve" ? "disetujui" : "ditolak";
      const updatedReqs = currentReqs.map((r) =>
        r.id === requestId ? { ...r, status: nextStatus as "disetujui" | "ditolak" } : r,
      );
      saveDemoAchievementRequests(updatedReqs);
      setRequests(updatedReqs);
      setStatusNotice(
        decision === "approve"
          ? `Pengajuan "${targetReq.achievementTitle}" disetujui dan langsung diterapkan.`
          : `Pengajuan untuk "${targetReq.achievementTitle}" ditolak.`,
      );
      return;
    }

    const res = await fetch("/api/achievements/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, decision }),
    });
    if (res.ok) {
      await loadAchievementsData();
      setStatusNotice(
        decision === "approve"
          ? "Pengajuan perubahan disetujui dan diterapkan."
          : "Pengajuan perubahan ditolak.",
      );
    }
  }

  return (
    <div>
      {/* Hero + Search Bar Terpusat */}
      <section className="pt-28 sm:pt-40 pb-14 sm:pb-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-hairline mb-8 shadow-subtle">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={siteConfig.media.itbLogo}
                alt={siteConfig.media.itbLogoAlt}
                width={18}
                height={18}
                className="h-[18px] w-[18px] object-contain"
              />
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Ikasatu ITB &bull; Achievements
              </span>
            </div>

            <h1 className="hero-display uppercase text-ink mb-5">
              IKASATU ACHIEVEMENTS
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-muted max-w-xl mx-auto mb-9">
              Catatan pencapaian dan prestasi anggota Ikatan Alumni Santo Thomas 1 di Institut
              Teknologi Bandung.
            </p>

            {/* Search Bar */}
            <div className="relative max-w-xl mx-auto">
              <label htmlFor="achievements-search-input" className="sr-only">
                Cari nama pencapaian, anggota, atau tahun
              </label>
              <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle" />
              <input
                id="achievements-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama pencapaian, anggota, atau tahun..."
                className="h-12 w-full rounded-full bg-white border border-hairline pl-11 pr-11 text-sm sm:text-[15px] text-ink placeholder:text-subtle shadow-subtle focus:border-ink transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian prestasi"
                  className="pressable absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-canvas text-subtle hover:text-ink"
                >
                  <CloseIcon />
                </button>
              ) : null}
            </div>

            {/* Action Bar Login: Tambah Prestasi (Admin & Anggota) + Antrean Izin (Admin) */}
            {canAdd && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setFormOpen(true);
                  }}
                  className="pressable inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-neutral-800"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  Tambah Prestasi
                </button>

                {adminMode && (
                  <button
                    type="button"
                    onClick={() => setShowRequestsPanel((prev) => !prev)}
                    className="pressable inline-flex items-center gap-2 rounded-full bg-white border border-hairline px-4 py-2.5 text-xs sm:text-sm font-medium text-ink hover:border-ink"
                  >
                    <ShieldIcon className="h-3.5 w-3.5 text-diaBlue" />
                    <span>
                      Permintaan Perubahan ({pendingRequestCount})
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Daftar Pencapaian Dikelompokkan per Tahun */}
      <section className="border-t border-hairline py-14 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-12">
          {statusNotice && (
            <div
              role="status"
              className="rounded-2xl bg-white border border-ink px-4 py-3 text-xs sm:text-sm text-ink flex items-center justify-between gap-3"
            >
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                aria-label="Tutup notifikasi"
                className="text-subtle hover:text-ink"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {adminMode && showRequestsPanel && (
            <AdminAchievementRequestsPanel
              requests={requests}
              onDecide={handleAdminDecision}
            />
          )}

          {hasExampleItems && items.length > 0 ? (
            <div className="rounded-2xl bg-white border border-hairline px-4 py-3 text-xs sm:text-sm text-muted flex flex-wrap items-center justify-between gap-2">
              <span>
                Entri bertanda <strong className="font-medium text-ink">[Contoh]</strong> merupakan
                placeholder. Ganti atau tambahkan data prestasi asli langsung setelah masuk akun
                atau lewat <code className="font-mono text-xs text-ink">src/data/achievements.ts</code>.
              </span>
            </div>
          ) : null}

          {items.length === 0 ? (
            <div className="rounded-[28px] bg-white border border-hairline px-6 py-16 text-center space-y-4 max-w-2xl mx-auto">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas border border-hairline text-subtle">
                <TrophyIcon />
              </div>
              <h2 className="text-xl sm:text-2xl font-light text-ink">
                Belum ada data prestasi
              </h2>
              <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
                Daftar pencapaian anggota Ikasatu ITB akan tampil di sini setelah ditambahkan.
              </p>
            </div>
          ) : yearGroups.length === 0 ? (
            <div className="rounded-[28px] bg-white border border-hairline px-6 py-16 text-center space-y-4 max-w-2xl mx-auto">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas border border-hairline text-subtle">
                <TrophyIcon />
              </div>
              <h2 className="text-xl sm:text-2xl font-light text-ink">
                Tidak ada pencapaian ditemukan
              </h2>
              <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
                Tidak ditemukan hasil untuk kata kunci &ldquo;{trimmedQuery}&rdquo;.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="pressable inline-flex items-center justify-center rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
                >
                  Reset pencarian
                </button>
              </div>
            </div>
          ) : (
            yearGroups.map((group) => (
              <div key={group.year} className="space-y-6 sm:space-y-8">
                <div className="flex items-baseline justify-between gap-4 border-b border-hairline pb-4">
                  <h2 className="section-display text-ink tabular-nums">
                    {group.year}
                  </h2>
                  <span className="font-mono text-xs uppercase tracking-wider text-subtle tabular-nums">
                    {group.items.length} pencapaian
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {group.items.map((item) => (
                    <AchievementCard
                      key={item.id}
                      item={item}
                      canDirectEdit={canDirectMutate}
                      canRequestChange={Boolean(user && !canDirectMutate)}
                      onEdit={(target) => {
                        setEditingItem(target);
                        setFormOpen(true);
                      }}
                      onDelete={(target) => void handleDirectDelete(target)}
                      onRequestChange={(target) => setRequestTarget(target)}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <AchievementFormModal
        open={formOpen}
        editingItem={editingItem}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveAchievement}
      />

      <AchievementRequestModal
        target={requestTarget}
        onClose={() => setRequestTarget(null)}
        onSubmitRequest={handleSubmitChangeRequest}
      />
    </div>
  );
}
