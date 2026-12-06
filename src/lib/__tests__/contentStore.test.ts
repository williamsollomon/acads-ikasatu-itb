import { describe, expect, it } from "vitest";
import { getFacultyByCode } from "@/data/faculties";
import {
  applyAchievementChangeRequest,
  mergeFacultyCatalog,
  mergeFacultyInfo,
  validateAchievementInput,
  validateCourseInput,
  validateFacultyProfileInput,
  type AchievementChangeRequest,
} from "@/lib/contentStore";

describe("validasi & persetujuan Achievements", () => {
  it("memvalidasi input prestasi baru dengan daftar penerima dan url aman", () => {
    const invalid = validateAchievementInput({
      year: 1990,
      title: "AB",
      recipients: "",
      description: "Pendek",
    });
    expect(invalid.valid).toBe(false);

    const valid = validateAchievementInput({
      year: 2026,
      title: "Juara 1 Gemastik",
      recipients: "Budi, Citra",
      description: "Berhasil meraih juara pertama kategori pengembangan perangkat lunak.",
      detailUrl: "https://itb.ac.id/berita",
    });
    expect(valid.valid).toBe(true);
    expect(valid.data?.recipients).toEqual(["Budi", "Citra"]);
  });

  it("menerapkan pengajuan edit dan hapus prestasi saat disetujui admin", () => {
    const base = [
      {
        id: "a1",
        year: 2026,
        title: "Judul Lama",
        recipients: ["Andi"],
        description: "Deskripsi lama yang cukup panjang.",
        imageUrl: null,
        detailUrl: null,
      },
      {
        id: "a2",
        year: 2026,
        title: "Judul Kedua",
        recipients: ["Sari"],
        description: "Deskripsi kedua yang cukup panjang.",
        imageUrl: null,
        detailUrl: null,
      },
    ];

    const editReq: AchievementChangeRequest = {
      id: "r1",
      achievementId: "a1",
      achievementTitle: "Judul Lama",
      requestedByUserId: "u1",
      requestedByName: "Andi",
      actionType: "edit",
      reason: "Salah ketik nama lomba",
      proposedPatch: { title: "Judul Baru Diperbaiki" },
      status: "menunggu",
      createdAt: "2026-12-06T00:00:00.000Z",
    };

    const afterEdit = applyAchievementChangeRequest(base, editReq);
    expect(afterEdit[0].title).toBe("Judul Baru Diperbaiki");
    expect(afterEdit).toHaveLength(2);

    const deleteReq: AchievementChangeRequest = {
      ...editReq,
      id: "r2",
      achievementId: "a2",
      actionType: "delete",
      reason: "Entri duplikat",
    };
    const afterDelete = applyAchievementChangeRequest(afterEdit, deleteReq);
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0].id).toBe("a1");
  });
});

describe("pustaka materi & pengenalan fakultas", () => {
  it("memvalidasi mata kuliah baru dengan kode uppercase dan SKS 1..6", () => {
    expect(
      validateCourseInput({
        faculty: "FTI",
        semesterLabel: "Semester 3",
        code: "ti-2101",
        name: "Pengantar Teknik Industri",
        sks: 3,
        description: "Konsep dasar sistem terintegrasi.",
        driveUrl: "https://drive.google.com/drive/folders/abc",
      }),
    ).toMatchObject({
      valid: true,
      data: {
        faculty: "FTI",
        code: "TI-2101",
        sks: 3,
      },
    });

    expect(
      validateCourseInput({
        faculty: "FTI",
        semesterLabel: "Sem 3",
        code: "TI2101",
        name: "Matkul",
        sks: 9,
      }).valid,
    ).toBe(false);
  });

  it("menggabungkan materi kustom ke fakultas kosong (FTI) dan menimpa link Drive di STEI-K", () => {
    const ftiMerged = mergeFacultyCatalog("FTI", [
      {
        id: "c1",
        faculty: "FTI",
        semesterLabel: "Semester 1 (TPB)",
        code: "TI1101",
        name: "Pengantar Rekayasa Industri",
        sks: 2,
        description: "Materi dari anggota FTI.",
        driveUrl: "https://drive.google.com/drive/folders/fti",
      },
    ]);
    expect(ftiMerged.semesters).toHaveLength(1);
    expect(ftiMerged.semesters[0].courseCodes).toEqual(["TI1101"]);
    expect(ftiMerged.driveLinksMap.TI1101).toBe(
      "https://drive.google.com/drive/folders/fti",
    );

    const steikMerged = mergeFacultyCatalog("STEI-K", [
      {
        id: "c2",
        faculty: "STEI-K",
        semesterLabel: "Semester 2 IF",
        code: "IF1210",
        name: "Algoritma dan Pemrograman 1",
        sks: 3,
        description: "Link Drive terbaru.",
        driveUrl: "https://drive.google.com/drive/folders/if1210-baru",
      },
    ]);
    expect(steikMerged.driveLinksMap.IF1210).toBe(
      "https://drive.google.com/drive/folders/if1210-baru",
    );
  });

  it("memvalidasi dan menggabungkan pengenalan fakultas & prodi", () => {
    const res = validateFacultyProfileInput({
      faculty: "FTI",
      fullName: "Fakultas Teknologi Industri",
      description: "Deskripsi resmi FTI ITB.",
      officialUrl: "https://fti.itb.ac.id",
      programs: [
        { name: "Teknik Industri", officialUrl: "https://ti.itb.ac.id" },
      ],
    });
    expect(res.valid).toBe(true);

    const merged = mergeFacultyInfo(getFacultyByCode("FTI"), res.data);
    expect(merged.description).toBe("Deskripsi resmi FTI ITB.");
    expect(merged.programs).toHaveLength(1);
  });
});
