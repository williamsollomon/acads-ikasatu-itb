"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { isAdmin } from "@/lib/auth";
import { prepareImageForUpload } from "@/lib/clientUpload";
import {
  DEFAULT_SITE_MEDIA,
  loadDemoSiteMedia,
  saveDemoSiteMedia,
  validateSiteMedia,
  type SiteMediaConfig,
} from "@/lib/siteMedia";
import { useAuth } from "@/components/auth/AuthProvider";
import { CloseIcon, UploadIcon } from "@/components/ui/Icons";

export type SiteMediaSlotFocus = "all" | "heroPhoto" | "heroBg" | "footerBg";

interface SiteMediaContextValue {
  media: SiteMediaConfig;
  openMediaEditor: (focus?: SiteMediaSlotFocus) => void;
  closeMediaEditor: () => void;
}

const SiteMediaContext = createContext<SiteMediaContextValue | null>(null);

async function fileToWebpDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar."));
      el.src = objectUrl;
    });

    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas browser tidak tersedia.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.84);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function SiteMediaProvider({ children }: { children: ReactNode }) {
  const { configured, loading: authLoading, user } = useAuth();
  const [media, setMedia] = useState<SiteMediaConfig>(() => ({
    ...DEFAULT_SITE_MEDIA,
  }));
  const [open, setOpen] = useState(false);
  const [focusSlot, setFocusSlot] = useState<SiteMediaSlotFocus>("all");
  const [draft, setDraft] = useState<SiteMediaConfig>(() => ({
    ...DEFAULT_SITE_MEDIA,
  }));
  const [uploadingSlot, setUploadingSlot] = useState<
    "hero-photo" | "hero-bg" | "footer-bg" | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSiteMedia = useCallback(async () => {
    if (authLoading) return;
    if (!configured) {
      setMedia(loadDemoSiteMedia());
      return;
    }

    try {
      const res = await fetch("/api/site/media", { cache: "no-store" });
      const data = (await res.json()) as { media?: SiteMediaConfig };
      if (res.ok && data.media) {
        setMedia(data.media);
      }
    } catch {
      // Pertahankan media terakhir jika offline
    }
  }, [authLoading, configured]);

  useEffect(() => {
    void loadSiteMedia();
  }, [loadSiteMedia]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving && !uploadingSlot) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving, uploadingSlot]);

  const openMediaEditor = useCallback(
    (focus: SiteMediaSlotFocus = "all") => {
      setDraft({ ...media });
      setFocusSlot(focus);
      setError(null);
      setOpen(true);
    },
    [media],
  );

  const closeMediaEditor = useCallback(() => {
    if (saving || uploadingSlot) return;
    setOpen(false);
    setError(null);
  }, [saving, uploadingSlot]);

  async function handleUploadFile(
    event: React.ChangeEvent<HTMLInputElement>,
    slot: "hero-photo" | "hero-bg" | "footer-bg",
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    setUploadingSlot(slot);
    try {
      let nextUrl = "";
      if (!configured) {
        nextUrl = await fileToWebpDataUrl(file);
      } else {
        const uploadFile = await prepareImageForUpload(file);
        const formData = new FormData();
        formData.append("file", uploadFile);
        formData.append("slot", slot);
        const res = await fetch("/api/site/upload-media", {
          method: "POST",
          body: formData,
        });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) {
          setError(json.error ?? "Gagal mengunggah gambar.");
          return;
        }
        nextUrl = json.url;
      }

      setDraft((prev) => ({
        ...prev,
        ...(slot === "hero-photo" ? { heroPhotoUrl: nextUrl } : {}),
        ...(slot === "hero-bg" ? { heroBgUrl: nextUrl } : {}),
        ...(slot === "footer-bg" ? { footerBgUrl: nextUrl } : {}),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses file gambar.");
    } finally {
      setUploadingSlot(null);
    }
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const validation = validateSiteMedia(draft);
    if (!validation.valid || !validation.media) {
      setError(validation.error ?? "Data media belum valid.");
      return;
    }

    setSaving(true);
    try {
      if (!configured) {
        saveDemoSiteMedia(validation.media);
        setMedia(validation.media);
        setOpen(false);
        return;
      }

      const res = await fetch("/api/site/media", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ media: validation.media }),
      });
      const json = (await res.json()) as {
        media?: SiteMediaConfig;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan perubahan media.");
        return;
      }
      setMedia(json.media ?? validation.media);
      setOpen(false);
    } finally {
      setSaving(false);
    }
  }

  const adminMode = isAdmin(user);
  const busy = saving || uploadingSlot !== null;

  return (
    <SiteMediaContext.Provider
      value={{ media, openMediaEditor, closeMediaEditor }}
    >
      {children}

      {open && adminMode && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="site-media-modal-title"
              className="fixed inset-0 z-[65] flex items-center justify-center p-4"
            >
              <div
                aria-hidden="true"
                onClick={closeMediaEditor}
                className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-backdrop-fade"
              />

              <div className="relative z-10 w-full max-w-2xl rounded-[28px] bg-white border border-hairline shadow-window overflow-hidden animate-folder-spring">
                <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-hairline">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                      PENGATURAN ADMIN • MEDIA WEBSITE
                    </p>
                    <h2
                      id="site-media-modal-title"
                      className="mt-1 text-2xl font-light text-ink"
                    >
                      Edit Foto Hero &amp; Background
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-muted">
                      Ubah foto utama Hero, background Hero, dan background Footer secara langsung.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeMediaEditor}
                    disabled={busy}
                    aria-label="Tutup dialog edit media"
                    className="pressable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas border border-hairline text-ink hover:border-ink"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>

                <form
                  onSubmit={handleSave}
                  className="p-6 space-y-5 max-h-[78vh] overflow-y-auto"
                >
                  {error ? (
                    <div
                      role="alert"
                      className="rounded-2xl bg-canvas border border-[#C96442] px-4 py-3 text-xs sm:text-sm text-[#9B3B1E]"
                    >
                      {error}
                    </div>
                  ) : null}

                  {/* 1. Foto Preview Hero */}
                  <div
                    className={`rounded-2xl border p-4 space-y-3 ${
                      focusSlot === "heroPhoto"
                        ? "bg-white border-ink"
                        : "bg-canvas border-hairline"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          1. Foto Preview Hero (/academic)
                        </p>
                        <p className="text-xs text-muted">
                          Foto besar pada jendela pratinjau di halaman utama Academic.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            heroPhotoUrl: DEFAULT_SITE_MEDIA.heroPhotoUrl,
                            heroPhotoCaption: DEFAULT_SITE_MEDIA.heroPhotoCaption,
                          }))
                        }
                        className="text-xs text-muted hover:text-ink underline"
                      >
                        Reset bawaan
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={draft.heroPhotoUrl}
                        alt="Pratinjau foto preview hero"
                        className="h-24 w-40 rounded-xl object-cover border border-hairline bg-white shrink-0"
                      />
                      <div className="flex-1 space-y-2.5">
                        <label className="pressable inline-flex items-center gap-1.5 rounded-full bg-white border border-hairline px-4 py-2 text-xs font-medium text-ink cursor-pointer hover:border-ink">
                          <UploadIcon className="h-3.5 w-3.5" />
                          {uploadingSlot === "hero-photo"
                            ? "Mengunggah..."
                            : "Unggah Foto Baru"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            disabled={busy}
                            onChange={(e) => void handleUploadFile(e, "hero-photo")}
                          />
                        </label>
                        <div>
                          <label
                            htmlFor="site-media-hero-caption"
                            className="block font-mono text-[10px] uppercase tracking-wider text-muted mb-1"
                          >
                            Label Teks di Pojok Foto (Opsional)
                          </label>
                          <input
                            id="site-media-hero-caption"
                            type="text"
                            maxLength={60}
                            value={draft.heroPhotoCaption}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                heroPhotoCaption: e.target.value,
                              }))
                            }
                            placeholder="Kosongkan bila tidak ingin menampilkan badge"
                            className="h-9 w-full rounded-xl bg-white border border-hairline px-3 text-xs text-ink focus:border-ink focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. Background Hero */}
                  <div
                    className={`rounded-2xl border p-4 space-y-3 ${
                      focusSlot === "heroBg"
                        ? "bg-white border-ink"
                        : "bg-canvas border-hairline"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          2. Foto Background Hero (/academic)
                        </p>
                        <p className="text-xs text-muted">
                          Latar belakang halus di bagian atas halaman Academic.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              heroBgUrl: prev.heroPhotoUrl,
                            }))
                          }
                          className="text-xs text-ink hover:underline"
                        >
                          Samakan dengan Foto Preview
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              heroBgUrl: DEFAULT_SITE_MEDIA.heroBgUrl,
                            }))
                          }
                          className="text-xs text-muted hover:text-ink underline"
                        >
                          Reset bawaan
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={draft.heroBgUrl}
                        alt="Pratinjau background hero"
                        className="h-20 w-36 rounded-xl object-cover border border-hairline bg-white shrink-0"
                      />
                      <label className="pressable inline-flex items-center gap-1.5 rounded-full bg-white border border-hairline px-4 py-2 text-xs font-medium text-ink cursor-pointer hover:border-ink">
                        <UploadIcon className="h-3.5 w-3.5" />
                        {uploadingSlot === "hero-bg"
                          ? "Mengunggah..."
                          : "Unggah Background Hero"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={busy}
                          onChange={(e) => void handleUploadFile(e, "hero-bg")}
                        />
                      </label>
                    </div>
                  </div>

                  {/* 3. Background Footer */}
                  <div
                    className={`rounded-2xl border p-4 space-y-3 ${
                      focusSlot === "footerBg"
                        ? "bg-white border-ink"
                        : "bg-canvas border-hairline"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          3. Foto Background Footer
                        </p>
                        <p className="text-xs text-muted">
                          Latar belakang foto di bagian bawah (footer) seluruh halaman.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            footerBgUrl: DEFAULT_SITE_MEDIA.footerBgUrl,
                          }))
                        }
                        className="text-xs text-muted hover:text-ink underline"
                      >
                        Reset bawaan
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={draft.footerBgUrl}
                        alt="Pratinjau background footer"
                        className="h-20 w-36 rounded-xl object-cover border border-hairline bg-white shrink-0"
                      />
                      <label className="pressable inline-flex items-center gap-1.5 rounded-full bg-white border border-hairline px-4 py-2 text-xs font-medium text-ink cursor-pointer hover:border-ink">
                        <UploadIcon className="h-3.5 w-3.5" />
                        {uploadingSlot === "footer-bg"
                          ? "Mengunggah..."
                          : "Unggah Background Footer"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={busy}
                          onChange={(e) => void handleUploadFile(e, "footer-bg")}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-hairline">
                    <button
                      type="button"
                      onClick={closeMediaEditor}
                      disabled={busy}
                      className="pressable rounded-full border border-hairline px-4 py-2 text-xs font-medium text-muted hover:text-ink"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="pressable rounded-full bg-ink px-5 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                    >
                      {saving ? "Menyimpan..." : "Simpan Media Website"}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body,
          )
        : null}
    </SiteMediaContext.Provider>
  );
}

export function useSiteMedia(): SiteMediaContextValue {
  const ctx = useContext(SiteMediaContext);
  if (!ctx) {
    throw new Error("useSiteMedia harus digunakan di dalam SiteMediaProvider.");
  }
  return ctx;
}
