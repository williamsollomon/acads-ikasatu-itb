"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { AchievementItem } from "@/data/achievements";
import type {
  AchievementChangeRequest,
  AchievementProposedPatch,
} from "@/lib/contentStore";
import { validateAchievementInput } from "@/lib/contentStore";
import { prepareImageForUpload } from "@/lib/clientUpload";
import { CheckIcon, CloseIcon, ShieldIcon, UploadIcon } from "@/components/ui/Icons";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/utils";

interface AchievementFormModalProps {
  open: boolean;
  editingItem: AchievementItem | null;
  onClose: () => void;
  onSave: (
    payload: Omit<AchievementItem, "id">,
    editId?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function AchievementFormModal({
  open,
  editingItem,
  onClose,
  onSave,
}: AchievementFormModalProps) {
  const { configured } = useAuth();
  const [year, setYear] = useState("2026");
  const [title, setTitle] = useState("");
  const [recipientsText, setRecipientsText] = useState("");
  const [description, setDescription] = useState("");
  const [detailUrl, setDetailUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingItem) {
      setYear(String(editingItem.year));
      setTitle(editingItem.title);
      setRecipientsText(editingItem.recipients.join(", "));
      setDescription(editingItem.description);
      setDetailUrl(editingItem.detailUrl ?? "");
      setImageUrl(editingItem.imageUrl ?? "");
    } else {
      setYear("2026");
      setTitle("");
      setRecipientsText("");
      setDescription("");
      setDetailUrl("");
      setImageUrl("");
    }
  }, [open, editingItem]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saving, onClose]);

  if (!open || typeof document === "undefined") return null;

  async function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      if (!configured) {
        const objectUrl = URL.createObjectURL(file);
        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error("Gagal membaca file gambar."));
            el.src = objectUrl;
          });
          const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas browser tidak tersedia.");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setImageUrl(canvas.toDataURL("image/webp", 0.82));
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
        return;
      }

      const uploadFile = await prepareImageForUpload(file);
      const formData = new FormData();
      formData.append("file", uploadFile);
      const res = await fetch("/api/achievements/upload-media", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setError(json.error ?? "Gagal mengunggah foto prestasi.");
        return;
      }
      setImageUrl(json.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses foto.");
    } finally {
      setUploadingPhoto(false);
      event.target.value = "";
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const validation = validateAchievementInput({
      year: Number(year),
      title,
      recipients: recipientsText,
      description,
      detailUrl: detailUrl.trim() || null,
      imageUrl: imageUrl.trim() || null,
    });

    if (!validation.valid || !validation.data) {
      setError(validation.error ?? "Data prestasi belum lengkap.");
      return;
    }

    setSaving(true);
    try {
      const res = await onSave(validation.data, editingItem?.id);
      if (!res.ok) {
        setError(res.error ?? "Gagal menyimpan prestasi.");
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ach-form-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (!saving) onClose();
        }}
        className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-backdrop-fade"
      />
      <div className="relative z-10 w-full max-w-lg rounded-[28px] bg-white border border-hairline shadow-window overflow-hidden animate-folder-spring">
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-hairline">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-subtle">
              ACHIEVEMENTS IKASATU ITB
            </p>
            <h2 id="ach-form-title" className="mt-1 text-2xl font-light text-ink">
              {editingItem ? "Edit Prestasi" : "Tambah Prestasi Baru"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup modal prestasi"
            className="pressable inline-flex h-9 w-9 items-center justify-center rounded-full bg-canvas border border-hairline text-ink hover:border-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-canvas border border-[#C96442] px-4 py-3 text-xs sm:text-sm text-[#9B3B1E]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="ach-year" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
                Tahun
              </label>
              <input
                id="ach-year"
                type="number"
                required
                min={2026}
                max={2035}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm tabular-nums focus:border-ink focus:outline-none"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="ach-title" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
                Judul Pencapaian
              </label>
              <input
                id="ach-title"
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mis. Juara 1 Hackathon Nasional"
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ach-recipients" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
              Anggota Penerima (pisahkan dengan koma)
            </label>
            <input
              id="ach-recipients"
              type="text"
              required
              value={recipientsText}
              onChange={(e) => setRecipientsText(e.target.value)}
              placeholder="Mis. Andi Wijaya, Budi Santoso"
              className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3.5 text-sm focus:border-ink focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ach-desc" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
              Ringkasan Singkat
            </label>
            <textarea
              id="ach-desc"
              rows={3}
              required
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ceritakan peringkat, kategori lomba, dan penyelenggara..."
              className="w-full rounded-xl bg-canvas border border-hairline px-3.5 py-2.5 text-sm focus:border-ink focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="ach-detail-url" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
                Tautan Berita (Opsional)
              </label>
              <input
                id="ach-detail-url"
                type="url"
                value={detailUrl}
                onChange={(e) => setDetailUrl(e.target.value)}
                placeholder="https://..."
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm focus:border-ink focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ach-image-url" className="block font-mono text-[11px] uppercase tracking-wider text-muted">
                  Foto Dokumentasi (Opsional)
                </label>
                <label className="pressable inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full bg-canvas border border-hairline px-2.5 py-0.5 text-[11px] font-medium text-ink cursor-pointer hover:border-ink">
                  <UploadIcon className="h-3 w-3" />
                  <span>{uploadingPhoto ? "Mengunggah..." : "Unggah Foto"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingPhoto || saving}
                    onChange={(e) => void handlePhotoUpload(e)}
                    className="sr-only"
                  />
                </label>
              </div>
              <input
                id="ach-image-url"
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... atau unggah foto"
                className="h-11 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="pressable rounded-full px-4 py-2 text-xs font-medium text-muted hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="pressable rounded-full bg-ink px-5 py-2.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : editingItem ? "Simpan Perubahan" : "Tambahkan Prestasi"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

interface AchievementRequestModalProps {
  target: AchievementItem | null;
  onClose: () => void;
  onSubmitRequest: (input: {
    achievementId: string;
    achievementTitle: string;
    actionType: "edit" | "delete";
    reason: string;
    proposedPatch?: AchievementProposedPatch;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export function AchievementRequestModal({
  target,
  onClose,
  onSubmitRequest,
}: AchievementRequestModalProps) {
  const [actionType, setActionType] = useState<"edit" | "delete">("edit");
  const [reason, setReason] = useState("");
  const [title, setTitle] = useState("");
  const [recipientsText, setRecipientsText] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!target) return;
    setError(null);
    setActionType("edit");
    setReason("");
    setTitle(target.title);
    setRecipientsText(target.recipients.join(", "));
    setDescription(target.description);
  }, [target]);

  if (!target || typeof document === "undefined") return null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!target) return;
    setError(null);

    const cleanReason = reason.trim();
    if (cleanReason.length < 3) {
      setError("Tuliskan alasan pengajuan minimal 3 karakter untuk admin.");
      return;
    }

    const recipients = recipientsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const res = await onSubmitRequest({
        achievementId: target.id,
        achievementTitle: target.title,
        actionType,
        reason: cleanReason,
        proposedPatch:
          actionType === "edit"
            ? {
                title: title.trim() || target.title,
                recipients: recipients.length > 0 ? recipients : target.recipients,
                description: description.trim() || target.description,
              }
            : undefined,
      });
      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim permintaan ke admin.");
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ach-req-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (!saving) onClose();
        }}
        className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-backdrop-fade"
      />
      <div className="relative z-10 w-full max-w-lg rounded-[28px] bg-white border border-hairline shadow-window overflow-hidden animate-folder-spring">
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-hairline">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-diaBlue">
              BUTUH PERSETUJUAN ADMIN
            </p>
            <h2 id="ach-req-title" className="mt-1 text-xl font-medium text-ink">
              Ajukan Edit / Hapus Prestasi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup modal pengajuan"
            className="pressable inline-flex h-9 w-9 items-center justify-center rounded-full bg-canvas border border-hairline text-ink"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="rounded-2xl bg-canvas border border-hairline px-4 py-3 text-xs text-muted">
            Anggota hanya dapat menambahkan prestasi baru. Untuk mengubah atau menghapus{" "}
            <strong className="text-ink">{target.title}</strong>, kirim pengajuan izin ke
            Admin di bawah ini.
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-canvas border border-[#C96442] px-4 py-3 text-xs text-[#9B3B1E]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5 rounded-full bg-canvas border border-hairline p-1">
            <button
              type="button"
              onClick={() => setActionType("edit")}
              className={cn(
                "pressable rounded-full py-2 text-xs font-medium",
                actionType === "edit" ? "bg-ink text-white" : "text-muted hover:text-ink"
              )}
            >
              Ajukan Edit
            </button>
            <button
              type="button"
              onClick={() => setActionType("delete")}
              className={cn(
                "pressable rounded-full py-2 text-xs font-medium",
                actionType === "delete"
                  ? "bg-[#9B3B1E] text-white"
                  : "text-muted hover:text-ink"
              )}
            >
              Ajukan Hapus
            </button>
          </div>

          {actionType === "edit" && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Usulan Judul Baru
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Usulan Penerima (pisah koma)
                </label>
                <input
                  type="text"
                  value={recipientsText}
                  onChange={(e) => setRecipientsText(e.target.value)}
                  className="h-10 w-full rounded-xl bg-canvas border border-hairline px-3 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Usulan Ringkasan
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl bg-canvas border border-hairline px-3 py-2 text-sm resize-none"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="ach-req-reason" className="block font-mono text-[10px] uppercase tracking-wider text-muted">
              Alasan Pengajuan ke Admin
            </label>
            <textarea
              id="ach-req-reason"
              rows={2}
              required
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Mis. salah ejaan nama peserta atau data lomba dobel..."
              className="w-full rounded-xl bg-canvas border border-hairline px-3 py-2 text-sm resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="pressable rounded-full px-4 py-2 text-xs font-medium text-muted hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="pressable rounded-full bg-ink px-5 py-2.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {saving ? "Mengirim..." : "Kirim Izin ke Admin"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

interface AdminAchievementRequestsPanelProps {
  requests: readonly AchievementChangeRequest[];
  onDecide: (requestId: string, decision: "approve" | "reject") => Promise<void>;
}

export function AdminAchievementRequestsPanel({
  requests,
  onDecide,
}: AdminAchievementRequestsPanelProps) {
  const pending = requests.filter((r) => r.status === "menunggu");

  return (
    <div className="rounded-[24px] bg-white border border-hairline p-5 sm:p-6 shadow-subtle space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldIcon className="h-4 w-4 text-diaBlue" />
          <h2 className="text-base font-medium text-ink">
            Permintaan Edit / Hapus dari Anggota ({pending.length} menunggu)
          </h2>
        </div>
      </div>

      {pending.length === 0 ? (
        <p className="text-xs sm:text-sm text-muted">
          Tidak ada pengajuan perubahan prestasi yang menunggu persetujuan.
        </p>
      ) : (
        <div className="space-y-3">
          {pending.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl bg-canvas border border-hairline p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase",
                      req.actionType === "delete"
                        ? "bg-[#9B3B1E] text-white"
                        : "bg-diaBlue text-white"
                    )}
                  >
                    {req.actionType === "delete" ? "AJUKAN HAPUS" : "AJUKAN EDIT"}
                  </span>
                  <span className="text-xs font-medium text-ink truncate">
                    {req.achievementTitle}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  Pengaju: <strong className="text-ink">{req.requestedByName}</strong> &middot;
                  Alasan: &ldquo;{req.reason}&rdquo;
                </p>
                {req.actionType === "edit" && req.proposedPatch?.title && (
                  <p className="font-mono text-[11px] text-subtle">
                    Usulan judul: {req.proposedPatch.title}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void onDecide(req.id, "approve")}
                  className="pressable inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
                >
                  <CheckIcon className="h-3.5 w-3.5" />
                  Setujui
                </button>
                <button
                  type="button"
                  onClick={() => void onDecide(req.id, "reject")}
                  className="pressable inline-flex items-center gap-1 rounded-full bg-white border border-hairline px-3.5 py-1.5 text-xs font-medium text-ink hover:border-ink"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                  Tolak
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
