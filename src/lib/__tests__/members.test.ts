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
    year: 2024,
    academicStatus: "Alumni",
    roleType: "pj",
    name: "Budi Santoso",
    faculty: "STEI-K",
    major: "Teknik Informatika",
    quote: "Tetap solid.",
    bio: "Anggota angkatan 2024.",
    photoUrl: null,
    profileUrl: null,
  },
  {
    id: "m2",
    year: 2025,
    academicStatus: "Mahasiswa",
    roleType: "anggota",
    name: "Citra Lestari",
    faculty: "FTI",
    major: "Teknik Industri",
    quote: "Belajar bersama.",
    bio: "Anggota angkatan 2025.",
    photoUrl: null,
    profileUrl: null,
  },
  {
    id: "m3",
    year: 2025,
    academicStatus: "Mahasiswa",
    roleType: "pj",
    name: "Andi Wijaya",
    faculty: "SBM",
    major: "Manajemen",
    quote: "Terus bertumbuh.",
    bio: "Koordinator angkatan 2025.",
    photoUrl: null,
    profileUrl: null,
  },
];

describe("direktori anggota", () => {
  it("mengambil daftar tahun unik secara menurun", () => {
    expect(getMemberYears(sampleMembers)).toEqual([2025, 2024]);
  });

  it("mengelompokkan anggota per tahun dengan PJ didahulukan sebelum anggota biasa", () => {
    const groups = filterAndGroupMembers(sampleMembers, "");
    expect(groups.map((g) => g.year)).toEqual([2025, 2024]);
    expect(groups[0].pjItems.map((m) => m.id)).toEqual(["m3"]);
    expect(groups[0].regularItems.map((m) => m.id)).toEqual(["m2"]);
    expect(groups[0].items.map((m) => m.id)).toEqual(["m3", "m2"]);
    expect(groups[1].pjItems.map((m) => m.id)).toEqual(["m1"]);
  });

  it("menyaring berdasarkan nama, fakultas, jurusan, tahun, atau peran PJ/Anggota", () => {
    expect(filterAndGroupMembers(sampleMembers, "citra")).toMatchObject([
      { year: 2025, items: [sampleMembers[1]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "stei-k")).toMatchObject([
      { year: 2024, items: [sampleMembers[0]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "", 2024)).toMatchObject([
      { year: 2024, items: [sampleMembers[0]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "", "all", "pj")).toMatchObject([
      { year: 2025, items: [sampleMembers[2]] },
      { year: 2024, items: [sampleMembers[0]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "", "all", "anggota")).toMatchObject([
      { year: 2025, items: [sampleMembers[1]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "penanggung jawab")).toMatchObject([
      { year: 2025, items: [sampleMembers[2]] },
      { year: 2024, items: [sampleMembers[0]] },
    ]);
    expect(filterAndGroupMembers(sampleMembers, "alumni")).toMatchObject([
      { year: 2024, items: [sampleMembers[0]] },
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
