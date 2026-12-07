import { describe, expect, it } from "vitest";
import { getProgramOptionsForFaculty, TPB_MAJOR_OPTION } from "@/data/faculties";
import {
  buildInitialAccessTagsForMember,
  canAddAchievement,
  canEditDumpPhoto,
  canEditMemberProfile,
  canManageFacultyAccess,
  canManageTagsAndRoles,
  canMutateAchievementDirectly,
  COSMETIC_TAG_TONES,
  COSMETIC_TAG_TONE_META,
  DEFAULT_COSMETIC_TAGS,
  formatAccessTagLabel,
  isAdmin,
  sanitizeSelfProfilePatch,
  slugifyTagLabel,
  syncOwnFacultyAccessTags,
  syncOwnFacultyMajorAccessTags,
  type AuthUser,
} from "@/lib/auth";
import { filterAndGroupMembers } from "@/lib/members";
import type { MemberItem } from "@/data/members";

const ADMIN_USER: AuthUser = {
  id: "u-admin",
  email: "admin@itb.ac.id",
  role: "admin",
  memberId: "m-admin",
  name: "Pengurus Admin",
  cosmeticTags: ["bossy"],
  accessTags: [{ faculty: "SBM", major: "Manajemen" }],
};

const MEMBER_USER: AuthUser = {
  id: "u-member",
  email: "anggota@itb.ac.id",
  role: "anggota",
  memberId: "m-self",
  name: "Anggota STEI-K",
  cosmeticTags: ["si-imut"],
  accessTags: [{ faculty: "STEI-K", major: "Teknik Informatika" }],
};

describe("katalog tag default", () => {
  it("menyertakan 4 tag biasa awal sesuai permintaan", () => {
    const labels = DEFAULT_COSMETIC_TAGS.map((t) => t.label);
    expect(labels).toEqual(["si imut", "pelawak", "ambiezz abiezz", "bossy"]);
  });

  it("menyertakan 12 pilihan warna tag classy dengan metadata lengkap", () => {
    expect(COSMETIC_TAG_TONES).toHaveLength(12);
    for (const tone of COSMETIC_TAG_TONES) {
      expect(COSMETIC_TAG_TONE_META[tone].label).toBeTruthy();
      expect(COSMETIC_TAG_TONE_META[tone].badgeClass).toContain("bg-");
      expect(COSMETIC_TAG_TONE_META[tone].swatchColor).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it("membuat slug bersih dari label tag", () => {
    expect(slugifyTagLabel("Si Imut!")).toBe("si-imut");
    expect(slugifyTagLabel("Ambiezz   Abiezz")).toBe("ambiezz-abiezz");
  });

  it("memformat label tag akses fakultas & prodi dengan rapi", () => {
    expect(
      formatAccessTagLabel({ faculty: "STEI-K", major: "Teknik Informatika" }),
    ).toBe("STEI-K · Teknik Informatika");
    expect(formatAccessTagLabel({ faculty: "FTI" })).toBe("FTI");
  });
});

describe("aturan hak akses Admin vs Anggota", () => {
  it("membedakan admin dan anggota untuk moderasi, tag, dan achievement", () => {
    expect(isAdmin(ADMIN_USER)).toBe(true);
    expect(isAdmin(MEMBER_USER)).toBe(false);
    expect(isAdmin(null)).toBe(false);

    expect(canManageTagsAndRoles(ADMIN_USER)).toBe(true);
    expect(canManageTagsAndRoles(MEMBER_USER)).toBe(false);

    expect(canAddAchievement(MEMBER_USER)).toBe(true);
    expect(canAddAchievement(null)).toBe(false);
    expect(canMutateAchievementDirectly(ADMIN_USER)).toBe(true);
    expect(canMutateAchievementDirectly(MEMBER_USER)).toBe(false);
  });

  it("membatasi edit profil anggota hanya ke profilnya sendiri kecuali admin", () => {
    expect(canEditMemberProfile(MEMBER_USER, "m-self")).toBe(true);
    expect(canEditMemberProfile(MEMBER_USER, "m-lain")).toBe(false);
    expect(canEditMemberProfile(ADMIN_USER, "m-lain")).toBe(true);
    expect(canEditMemberProfile(null, "m-self")).toBe(false);
  });

  it("membatasi akses pustaka & prodi anggota sesuai tag akses fakultasnya", () => {
    expect(canManageFacultyAccess(MEMBER_USER, "STEI-K")).toBe(true);
    expect(canManageFacultyAccess(MEMBER_USER, "FTI")).toBe(false);
    expect(canManageFacultyAccess(ADMIN_USER, "FTI")).toBe(true);
    expect(canManageFacultyAccess(null, "STEI-K")).toBe(false);
  });

  it("mengizinkan setiap akun yang sudah masuk untuk mengedit/menghapus foto dump tanpa izin admin", () => {
    expect(canEditDumpPhoto(MEMBER_USER, "u-member")).toBe(true);
    expect(canEditDumpPhoto(MEMBER_USER, "u-lain")).toBe(true);
    expect(canEditDumpPhoto(ADMIN_USER, "u-lain")).toBe(true);
    expect(canEditDumpPhoto(null, "u-member")).toBe(false);
  });
});

describe("sanitizeSelfProfilePatch & sinkronisasi tag prodi/fakultas", () => {
  it("mengizinkan anggota mengubah fakultas & prodi sendiri serta membuang field eskalasi role/accessTags", () => {
    const allowed = DEFAULT_COSMETIC_TAGS.map((t) => t.slug);
    const steikMajors = getProgramOptionsForFaculty("STEI-K");

    const cleaned = sanitizeSelfProfilePatch(
      {
        name: "Budi Baru",
        faculty: "FTMD",
        major: "Teknik Mesin",
        quote: "Gas terus!",
        bgColor: "#3f4c46",
        instagram: "@budi.itb",
        lineId: "budi_line",
        cosmeticTags: ["si-imut", "tag-ilegal"],
        // percobaan eskalasi hak akses tetap diblokir:
        role: "admin",
        roleType: "pj",
        accessTags: [{ faculty: "FTI" }],
      },
      allowed,
      steikMajors,
    ) as Record<string, unknown>;

    expect(cleaned.name).toBe("Budi Baru");
    expect(cleaned.faculty).toBe("FTMD");
    expect(cleaned.major).toBe("Teknik Mesin");
    expect(cleaned.bgColor).toBe("#3F4C46");
    expect(cleaned.instagram).toBe("budi.itb");
    expect(cleaned.lineId).toBe("budi_line");
    expect(cleaned.cosmeticTags).toEqual(["si-imut"]);
    expect(cleaned).not.toHaveProperty("role");
    expect(cleaned).not.toHaveProperty("roleType");
    expect(cleaned).not.toHaveProperty("accessTags");
    expect(cleaned).not.toHaveProperty("academicStatus");

    const invalidMajorCleaned = sanitizeSelfProfilePatch(
      { faculty: "STEI-K", major: "Teknik Mesin" },
      allowed,
      steikMajors,
    );
    expect(invalidMajorCleaned.faculty).toBe("STEI-K");
    expect(invalidMajorCleaned.major).toBeUndefined();
  });

  it("membentuk dan menyinkronkan accessTags saat registrasi, ubah prodi, atau ubah fakultas", () => {
    expect(buildInitialAccessTagsForMember("STEI-K", "Teknik Informatika")).toEqual([
      { faculty: "STEI-K", major: "Teknik Informatika" },
    ]);
    expect(buildInitialAccessTagsForMember("FTI", TPB_MAJOR_OPTION)).toEqual([
      { faculty: "FTI", major: null },
    ]);

    const synced = syncOwnFacultyMajorAccessTags(
      [
        { faculty: "STEI-K", major: "Teknik Informatika" },
        { faculty: "SBM", major: "Manajemen" },
      ],
      "STEI-K",
      "Sistem dan Teknologi Informasi",
    );
    expect(synced).toEqual([
      { faculty: "STEI-K", major: "Sistem dan Teknologi Informasi" },
      { faculty: "SBM", major: "Manajemen" },
    ]);

    const switchedFaculty = syncOwnFacultyAccessTags(
      [
        { faculty: "STEI-K", major: "Teknik Informatika" },
        { faculty: "SBM", major: "Manajemen" },
      ],
      "STEI-K",
      "FTMD",
      "Teknik Mesin",
    );
    expect(switchedFaculty).toEqual([
      { faculty: "FTMD", major: "Teknik Mesin" },
      { faculty: "SBM", major: "Manajemen" },
    ]);
  });
});

describe("pencarian tag di direktori anggota", () => {
  it("menemukan anggota berdasarkan label tag biasa maupun tag akses", () => {
    const list: MemberItem[] = [
      {
        id: "x1",
        year: 2026,
        roleType: "anggota",
        name: "Sari",
        faculty: "FITB",
        major: "Geologi",
        quote: "Salam bumi.",
        bio: "Bio.",
        photoUrl: null,
        profileUrl: null,
        cosmeticTags: ["ambiezz-abiezz"],
        accessTags: [{ faculty: "STEI-K", major: "Teknik Informatika" }],
      },
    ];

    expect(filterAndGroupMembers(list, "ambiezz abiezz")).toHaveLength(1);
    expect(filterAndGroupMembers(list, "teknik informatika")).toHaveLength(1);
  });
});
