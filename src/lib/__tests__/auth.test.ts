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
  DEFAULT_COSMETIC_TAGS,
  formatAccessTagLabel,
  isAdmin,
  sanitizeSelfProfilePatch,
  slugifyTagLabel,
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

  it("membatasi edit foto dump pada pemilik foto atau admin", () => {
    expect(canEditDumpPhoto(MEMBER_USER, "u-member")).toBe(true);
    expect(canEditDumpPhoto(MEMBER_USER, "u-lain")).toBe(false);
    expect(canEditDumpPhoto(ADMIN_USER, "u-lain")).toBe(true);
  });
});

describe("sanitizeSelfProfilePatch & sinkronisasi tag prodi", () => {
  it("membuang field terlarang seperti role, accessTags, roleType, dan tag tidak terdaftar, serta memvalidasi major dan kontak opsional", () => {
    const allowed = DEFAULT_COSMETIC_TAGS.map((t) => t.slug);
    const steikMajors = getProgramOptionsForFaculty("STEI-K");

    const cleaned = sanitizeSelfProfilePatch(
      {
        name: "Budi Baru",
        major: "Sistem dan Teknologi Informasi",
        quote: "Gas terus!",
        bgColor: "#3f4c46",
        instagram: "@budi.itb",
        lineId: "budi_line",
        cosmeticTags: ["si-imut", "tag-ilegal"],
        // percobaan eskalasi hak akses:
        role: "admin",
        roleType: "pj",
        accessTags: [{ faculty: "FTI" }],
        faculty: "FTMD",
      },
      allowed,
      steikMajors,
    ) as Record<string, unknown>;

    expect(cleaned.name).toBe("Budi Baru");
    expect(cleaned.major).toBe("Sistem dan Teknologi Informasi");
    expect(cleaned.bgColor).toBe("#3F4C46");
    expect(cleaned.instagram).toBe("budi.itb");
    expect(cleaned.lineId).toBe("budi_line");
    expect(cleaned.cosmeticTags).toEqual(["si-imut"]);
    expect(cleaned).not.toHaveProperty("role");
    expect(cleaned).not.toHaveProperty("roleType");
    expect(cleaned).not.toHaveProperty("accessTags");
    expect(cleaned).not.toHaveProperty("faculty");
    expect(cleaned).not.toHaveProperty("academicStatus");

    const invalidMajorCleaned = sanitizeSelfProfilePatch(
      { major: "Teknik Mesin" },
      allowed,
      steikMajors,
    );
    expect(invalidMajorCleaned.major).toBeUndefined();
  });

  it("membentuk dan menyinkronkan accessTags fakultas/prodi saat registrasi dan ubah prodi", () => {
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
