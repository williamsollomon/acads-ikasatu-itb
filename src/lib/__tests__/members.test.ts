import { describe, expect, it } from "vitest";
import type { MemberItem } from "@/data/members";
import {
  filterAndGroupMembers,
  getAdjacentMembers,
  getMemberYears,
} from "@/lib/members";

const sampleMembers: MemberItem[] = [
  {
    id: "m1",
    year: 2026,
    roleType: "pj",
    name: "Budi Santoso",
    faculty: "STEI-K",
    major: "Teknik Informatika",
    quote: "Tetap solid.",
    bio: "Anggota angkatan 2026.",
    photoUrl: null,
    profileUrl: null,
    cosmeticTags: ["ambiezz-abiezz"],
    accessTags: [{ faculty: "STEI-K", major: "Teknik Informatika" }],
  },
  {
    id: "m2",
    year: 2026,
    roleType: "anggota",
    name: "Citra Lestari",
    faculty: "FTI",
    major: "Teknik Industri",
    quote: "Belajar bersama.",
    bio: "Anggota teknik industri.",
    photoUrl: null,
    profileUrl: null,
    cosmeticTags: ["si-imut"],
    accessTags: [{ faculty: "FTI", major: "Teknik Industri" }],
  },
  {
    id: "m3",
    year: 2026,
    roleType: "pj",
    name: "Andi Wijaya",
    faculty: "SBM",
    major: "Manajemen",
    quote: "Terus bertumbuh.",
    bio: "Koordinator SBM.",
    photoUrl: null,
    profileUrl: null,
    cosmeticTags: ["bossy"],
    accessTags: [{ faculty: "SBM", major: "Manajemen" }],
  },
];

describe("direktori anggota khusus angkatan 2026", () => {
  it("mengambil daftar tahun unik secara menurun", () => {
    expect(getMemberYears(sampleMembers)).toEqual([2026]);
  });

  it("mengelompokkan anggota dengan PJ didahulukan sebelum anggota biasa", () => {
    const groups = filterAndGroupMembers(sampleMembers, "");
    expect(groups.map((g) => g.year)).toEqual([2026]);
    expect(groups[0].pjItems.map((m) => m.id)).toEqual(["m1", "m3"]);
    expect(groups[0].regularItems.map((m) => m.id)).toEqual(["m2"]);
    expect(groups[0].items.map((m) => m.id)).toEqual(["m1", "m3", "m2"]);
  });

  it("hanya menyaring berdasarkan nama, fakultas, prodi/jurusan, dan tag", () => {
    expect(filterAndGroupMembers(sampleMembers, "citra")).toMatchObject([
      { year: 2026, items: [sampleMembers[1]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "stei-k")).toMatchObject([
      { year: 2026, items: [sampleMembers[0]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "teknik industri")).toMatchObject([
      { year: 2026, items: [sampleMembers[1]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "ambiezz abiezz")).toMatchObject([
      { year: 2026, items: [sampleMembers[0]] },
    ]);

    // Kutipan, bio, atau kata peran ("penanggung jawab") tidak ikut dicocokkan oleh kotak pencarian
    expect(filterAndGroupMembers(sampleMembers, "tetap solid")).toEqual([]);
    expect(filterAndGroupMembers(sampleMembers, "penanggung jawab")).toEqual([]);

    // Filter peran tetap bekerja melalui tab filter peran
    expect(filterAndGroupMembers(sampleMembers, "", "all", "pj")).toMatchObject([
      { year: 2026, items: [sampleMembers[0], sampleMembers[2]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "", "all", "anggota")).toMatchObject([
      { year: 2026, items: [sampleMembers[1]] },
    ]);
  });

  it("menentukan anggota sebelumnya dan berikutnya untuk navigasi spotlight", () => {
    expect(getAdjacentMembers([], "x")).toEqual({
      active: null,
      prev: null,
      next: null,
    });

    const single = getAdjacentMembers([sampleMembers[0]], "m1");
    expect(single.active?.id).toBe("m1");
    expect(single.prev).toBeNull();
    expect(single.next).toBeNull();

    const first = getAdjacentMembers(sampleMembers, "m1");
    expect(first.active?.id).toBe("m1");
    expect(first.prev?.id).toBe("m3");
    expect(first.next?.id).toBe("m2");

    const fallback = getAdjacentMembers(sampleMembers, "tidak-ada");
    expect(fallback.active?.id).toBe("m1");
  });
});
