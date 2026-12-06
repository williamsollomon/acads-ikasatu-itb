import { describe, expect, it } from "vitest";
import {
  buildWhatsAppUrl,
  DEFAULT_CONTACT_PERSONS,
  validateContactPersons,
} from "@/lib/siteContacts";

describe("contact person Hubungi Kami", () => {
  it("memuat 2 nomor WA Penanggung Jawab bawaan sesuai spesifikasi pengguna", () => {
    expect(DEFAULT_CONTACT_PERSONS).toHaveLength(2);
    expect(DEFAULT_CONTACT_PERSONS[0].label).toBe("Penanggung Jawab 1");
    expect(DEFAULT_CONTACT_PERSONS[0].name).toBe("Rezon");
    expect(DEFAULT_CONTACT_PERSONS[0].phone).toBe("082368932200");
    expect(DEFAULT_CONTACT_PERSONS[1].label).toBe("Penanggung Jawab 2");
    expect(DEFAULT_CONTACT_PERSONS[1].name).toBe("Bezaleel");
    expect(DEFAULT_CONTACT_PERSONS[1].phone).toBe("081260990326");
  });

  it("mengubah nomor WA Indonesia menjadi tautan https://wa.me/62...", () => {
    expect(buildWhatsAppUrl("082368932200")).toBe("https://wa.me/6282368932200");
    expect(buildWhatsAppUrl("0812-6099-0326")).toBe("https://wa.me/6281260990326");
    expect(buildWhatsAppUrl("6281260990326")).toBe("https://wa.me/6281260990326");
  });

  it("memvalidasi pembaruan daftar CP oleh admin", () => {
    expect(validateContactPersons([]).valid).toBe(false);
    expect(
      validateContactPersons([
        { id: "cp-1", label: "CP 1", name: "PJ 1", phone: "123" },
      ]).valid,
    ).toBe(false);

    const ok = validateContactPersons([
      { id: "cp-1", label: "CP 1", name: "PJ 1", phone: "0823-6893-2200" },
    ]);
    expect(ok.valid).toBe(true);
    expect(ok.contacts?.[0].phone).toBe("082368932200");
  });
});
