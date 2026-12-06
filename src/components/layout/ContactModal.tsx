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
import {
  buildWhatsAppUrl,
  DEFAULT_CONTACT_PERSONS,
  loadDemoContactPersons,
  saveDemoContactPersons,
  validateContactPersons,
  type ContactPerson,
} from "@/lib/siteContacts";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  ExternalArrowIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/ui/Icons";

interface ContactModalContextValue {
  contacts: ContactPerson[];
  openContactModal: () => void;
  closeContactModal: () => void;
}

const ContactModalContext = createContext<ContactModalContextValue | null>(null);

export function ContactModalProvider({ children }: { children: ReactNode }) {
  const { configured, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [contacts, setContacts] = useState<ContactPerson[]>(() =>
    DEFAULT_CONTACT_PERSONS.map((c) => ({ ...c })),
  );

  // Mode edit khusus admin
  const [editing, setEditing] = useState(false);
  const [draftContacts, setDraftContacts] = useState<ContactPerson[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadContacts = useCallback(async () => {
    if (!configured) {
      setContacts(loadDemoContactPersons());
      return;
    }

    try {
      const res = await fetch("/api/site/contacts", { cache: "no-store" });
      const data = (await res.json()) as {
        contacts?: ContactPerson[];
      };
      if (res.ok && Array.isArray(data.contacts) && data.contacts.length > 0) {
        setContacts(data.contacts);
      }
    } catch {
      // Pertahankan daftar terakhir jika offline
    }
  }, [configured]);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) {
        setOpen(false);
        setEditing(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving]);

  const openContactModal = useCallback(() => {
    setError(null);
    setEditing(false);
    setOpen(true);
  }, []);

  const closeContactModal = useCallback(() => {
    if (saving) return;
    setOpen(false);
    setEditing(false);
    setError(null);
  }, [saving]);

  function handleStartEdit() {
    setDraftContacts(contacts.map((c) => ({ ...c })));
    setError(null);
    setEditing(true);
  }

  function handleDraftChange(
    index: number,
    field: "label" | "name" | "phone",
    value: string,
  ) {
    setDraftContacts((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function handleAddDraftCp() {
    if (draftContacts.length >= 6) return;
    const nextNum = draftContacts.length + 1;
    setDraftContacts((prev) => [
      ...prev,
      {
        id: `cp-${Date.now().toString(36)}`,
        label: `CP ${nextNum}`,
        name: `Penanggungjawab ${nextNum} IKASATU ITB`,
        phone: "",
      },
    ]);
  }

  function handleRemoveDraftCp(index: number) {
    if (draftContacts.length <= 1) return;
    setDraftContacts((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSaveContacts(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const validation = validateContactPersons(draftContacts);
    if (!validation.valid || !validation.contacts) {
      setError(validation.error ?? "Data CP belum valid.");
      return;
    }

    setSaving(true);
    try {
      if (!configured) {
        saveDemoContactPersons(validation.contacts);
        setContacts(validation.contacts);
        setEditing(false);
        return;
      }

      const res = await fetch("/api/site/contacts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contacts: validation.contacts }),
      });
      const json = (await res.json()) as {
        contacts?: ContactPerson[];
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan daftar CP.");
        return;
      }
      setContacts(json.contacts ?? validation.contacts);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyPhone(cp: ContactPerson) {
    try {
      await navigator.clipboard.writeText(cp.phone);
      setCopiedId(cp.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === cp.id ? null : prev));
      }, 1800);
    } catch {
      // Abaikan jika clipboard ditolak browser
    }
  }

  const adminMode = isAdmin(user);

  return (
    <ContactModalContext.Provider
      value={{ contacts, openContactModal, closeContactModal }}
    >
      {children}

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="contact-modal-title"
              className="fixed inset-0 z-[60] flex items-center justify-center p-4"
            >
              <div
                aria-hidden="true"
                onClick={closeContactModal}
                className="absolute inset-0 bg-black/45 backdrop-blur-sm animate-backdrop-fade"
              />

              <div className="relative z-10 w-full max-w-lg rounded-[28px] bg-white border border-hairline shadow-window overflow-hidden animate-folder-spring">
                {/* Header */}
                <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-hairline">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                      KONTAK RESMI IKASATU ITB
                    </p>
                    <h2
                      id="contact-modal-title"
                      className="mt-1 text-2xl font-light text-ink"
                    >
                      Hubungi Kami
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-muted">
                      Penanggungjawab (PJ) IKASATU ITB Angkatan 2026
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeContactModal}
                    disabled={saving}
                    aria-label="Tutup dialog Hubungi Kami"
                    className="pressable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-canvas border border-hairline text-ink hover:border-ink"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
                  {error ? (
                    <div
                      role="alert"
                      className="rounded-2xl bg-canvas border border-[#C96442] px-4 py-3 text-xs sm:text-sm text-[#9B3B1E]"
                    >
                      {error}
                    </div>
                  ) : null}

                  {editing && adminMode ? (
                    <form onSubmit={handleSaveContacts} className="space-y-4">
                      <div className="space-y-3">
                        {draftContacts.map((cp, idx) => (
                          <div
                            key={cp.id}
                            className="rounded-2xl bg-canvas border border-hairline p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                                Kontak #{idx + 1}
                              </span>
                              {draftContacts.length > 1 ? (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDraftCp(idx)}
                                  className="inline-flex items-center gap-1 text-xs text-[#9B3B1E] hover:underline"
                                >
                                  <TrashIcon className="h-3 w-3" />
                                  Hapus
                                </button>
                              ) : null}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                required
                                maxLength={24}
                                value={cp.label}
                                onChange={(e) =>
                                  handleDraftChange(idx, "label", e.target.value)
                                }
                                placeholder="Label (mis. CP 1)"
                                aria-label={`Label kontak ${idx + 1}`}
                                className="h-10 rounded-xl bg-white border border-hairline px-3 text-sm text-ink focus:border-ink focus:outline-none"
                              />
                              <input
                                type="tel"
                                required
                                maxLength={20}
                                value={cp.phone}
                                onChange={(e) =>
                                  handleDraftChange(idx, "phone", e.target.value)
                                }
                                placeholder="Nomor WA (08...)"
                                aria-label={`Nomor WhatsApp kontak ${idx + 1}`}
                                className="h-10 rounded-xl bg-white border border-hairline px-3 text-sm font-mono tabular-nums text-ink focus:border-ink focus:outline-none"
                              />
                            </div>

                            <input
                              type="text"
                              required
                              maxLength={80}
                              value={cp.name}
                              onChange={(e) =>
                                handleDraftChange(idx, "name", e.target.value)
                              }
                              placeholder="Nama / keterangan penanggungjawab"
                              aria-label={`Nama penanggungjawab ${idx + 1}`}
                              className="h-10 w-full rounded-xl bg-white border border-hairline px-3 text-sm text-ink focus:border-ink focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {draftContacts.length < 6 ? (
                          <button
                            type="button"
                            onClick={handleAddDraftCp}
                            className="pressable inline-flex items-center gap-1.5 rounded-full bg-canvas border border-hairline px-4 py-2 text-xs font-medium text-ink hover:border-ink"
                          >
                            <PlusIcon className="h-3.5 w-3.5" />
                            Tambah CP
                          </button>
                        ) : (
                          <span />
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(false);
                              setError(null);
                            }}
                            disabled={saving}
                            className="pressable rounded-full border border-hairline px-4 py-2 text-xs font-medium text-muted hover:text-ink"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            disabled={saving}
                            className="pressable rounded-full bg-ink px-5 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                          >
                            {saving ? "Menyimpan..." : "Simpan Daftar CP"}
                          </button>
                        </div>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="space-y-3">
                        {contacts.map((cp) => (
                          <div
                            key={cp.id}
                            className="rounded-2xl bg-canvas border border-hairline p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1.5 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex shrink-0 whitespace-nowrap items-center rounded-full bg-white border border-hairline px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-ink">
                                  {cp.label}
                                </span>
                                <span className="text-xs text-muted leading-snug">
                                  {cp.name}
                                </span>
                              </div>
                              <p className="font-mono text-lg font-medium tracking-tight text-ink tabular-nums">
                                {cp.phone}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleCopyPhone(cp)}
                                className="pressable inline-flex items-center gap-1 rounded-full bg-white border border-hairline px-3.5 py-2 text-xs font-medium text-ink hover:border-ink"
                              >
                                {copiedId === cp.id ? (
                                  <>
                                    <CheckIcon className="h-3.5 w-3.5 text-emerald-700" />
                                    <span>Tersalin</span>
                                  </>
                                ) : (
                                  <span>Salin</span>
                                )}
                              </button>
                              <a
                                href={buildWhatsAppUrl(cp.phone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="pressable inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
                              >
                                <span>Chat WA</span>
                                <ExternalArrowIcon />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>

                      {adminMode ? (
                        <div className="pt-2 border-t border-hairline flex justify-end">
                          <button
                            type="button"
                            onClick={handleStartEdit}
                            className="pressable inline-flex items-center gap-1.5 rounded-full bg-canvas border border-hairline px-4 py-2 text-xs font-medium text-ink hover:border-ink"
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                            Edit Nomor CP (Admin)
                          </button>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </ContactModalContext.Provider>
  );
}

export function useContactModal(): ContactModalContextValue {
  const ctx = useContext(ContactModalContext);
  if (!ctx) {
    throw new Error("useContactModal harus digunakan di dalam ContactModalProvider.");
  }
  return ctx;
}

export function ContactUsButton({
  className,
  onAfterClick,
  children,
}: {
  className?: string;
  onAfterClick?: () => void;
  children: ReactNode;
}) {
  const { openContactModal } = useContactModal();
  return (
    <button
      type="button"
      onClick={() => {
        onAfterClick?.();
        openContactModal();
      }}
      className={className}
    >
      {children}
    </button>
  );
}
