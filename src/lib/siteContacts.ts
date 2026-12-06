/**
 * =============================================================================
 * PANDUAN ADMIN — KONTAK PENANGGUNGJAWAB / HUBUNGI KAMI (src/lib/siteContacts.ts)
 * =============================================================================
 * - Mengatur daftar nomor WhatsApp CP resmi pada pop-up "Hubungi Kami".
 * - Nilai bawaan: CP 1 (082368932200) & CP 2 (081260990326).
 * - Admin dapat mengedit daftar CP langsung lewat tombol "Edit Nomor CP (Admin)"
 *   di pop-up Hubungi Kami tanpa perlu mengubah kode.
 * =============================================================================
 */

export interface ContactPerson {
  id: string;
  label: string;
  name: string;
  phone: string;
}

export const DEFAULT_CONTACT_PERSONS: readonly ContactPerson[] = [
  {
    id: "cp-1",
    label: "CP 1",
    name: "Penanggungjawab 1 IKASATU ITB",
    phone: "082368932200",
  },
  {
    id: "cp-2",
    label: "CP 2",
    name: "Penanggungjawab 2 IKASATU ITB",
    phone: "081260990326",
  },
] as const;

const DEMO_CONTACTS_STORAGE_KEY = "acads_ikasatu_contact_persons_v1";

/**
 * Mengambil hanya digit angka dari input nomor telepon/WhatsApp.
 */
export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

/**
 * Mengubah nomor WhatsApp Indonesia (mis. 0823...) menjadi tautan resmi https://wa.me/62...
 */
export function buildWhatsAppUrl(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return "#";
  if (digits.startsWith("0")) {
    return `https://wa.me/62${digits.slice(1)}`;
  }
  if (digits.startsWith("62")) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/62${digits}`;
}

export function validateContactPersons(rawList: unknown): {
  valid: boolean;
  contacts?: ContactPerson[];
  error?: string;
} {
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return {
      valid: false,
      error: "Minimal harus ada 1 contact person (CP).",
    };
  }

  if (rawList.length > 6) {
    return {
      valid: false,
      error: "Maksimal 6 contact person dapat ditampilkan.",
    };
  }

  const sanitized: ContactPerson[] = [];
  for (let idx = 0; idx < rawList.length; idx += 1) {
    const entry = rawList[idx];
    if (!entry || typeof entry !== "object") {
      return { valid: false, error: `Format CP ke-${idx + 1} tidak valid.` };
    }

    const obj = entry as Record<string, unknown>;
    const label =
      typeof obj.label === "string" && obj.label.trim()
        ? obj.label.trim().slice(0, 24)
        : `CP ${idx + 1}`;
    const name =
      typeof obj.name === "string" && obj.name.trim()
        ? obj.name.trim().slice(0, 80)
        : `Penanggungjawab ${idx + 1} IKASATU ITB`;
    const phoneRaw = typeof obj.phone === "string" ? obj.phone.trim() : "";
    const digits = normalizePhoneDigits(phoneRaw);

    if (digits.length < 9 || digits.length > 16) {
      return {
        valid: false,
        error: `Nomor WA untuk ${label} harus terdiri dari 9–16 digit angka.`,
      };
    }

    const id =
      typeof obj.id === "string" && obj.id.trim()
        ? obj.id.trim().slice(0, 32)
        : `cp-${idx + 1}`;

    sanitized.push({
      id,
      label,
      name,
      phone: digits,
    });
  }

  return { valid: true, contacts: sanitized };
}

export function loadDemoContactPersons(): ContactPerson[] {
  if (typeof window === "undefined") {
    return DEFAULT_CONTACT_PERSONS.map((c) => ({ ...c }));
  }

  try {
    const raw = window.localStorage.getItem(DEMO_CONTACTS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_CONTACT_PERSONS.map((c) => ({ ...c }));
    }
    const parsed = JSON.parse(raw) as unknown;
    const validation = validateContactPersons(parsed);
    if (validation.valid && validation.contacts) {
      return validation.contacts;
    }
  } catch {
    // Abaikan JSON rusak dan pakai bawaan
  }

  return DEFAULT_CONTACT_PERSONS.map((c) => ({ ...c }));
}

export function saveDemoContactPersons(contacts: readonly ContactPerson[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      DEMO_CONTACTS_STORAGE_KEY,
      JSON.stringify(contacts),
    );
  } catch {
    // Abaikan kuota penuh
  }
}
