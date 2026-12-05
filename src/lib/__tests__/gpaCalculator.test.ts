import { describe, expect, it } from "vitest";
import {
  CALCULATOR_STORAGE_VERSION,
  GRADE_WEIGHTS,
  addCourseToSemester,
  addSemester,
  calculateCumulativeSummary,
  calculateSemesterSummary,
  canRemoveSemester,
  clampSks,
  createInitialFacultyState,
  formatGpa,
  isValidSks,
  parseCalculatorStorage,
  removeCourseFromSemester,
  removeSemester,
  serializeCalculatorStorage,
  setSelectedTrack,
  updateCourseInSemester,
  type CalculatorCourse,
  type CalculatorSemester,
  type CalculatorStoragePayload,
} from "@/lib/gpaCalculator";

describe("bobot nilai & validasi SKS", () => {
  it("memiliki bobot nilai resmi ITB (A=4 sampai E=0)", () => {
    expect(GRADE_WEIGHTS).toEqual({
      A: 4,
      AB: 3.5,
      B: 3,
      BC: 2.5,
      C: 2,
      D: 1,
      E: 0,
    });
  });

  it("memvalidasi SKS hanya bilangan bulat 1 sampai 6", () => {
    for (const sks of [1, 2, 3, 4, 5, 6]) {
      expect(isValidSks(sks)).toBe(true);
    }

    for (const invalid of [0, -1, 7, 2.5, 1.1, Number.NaN, Number.POSITIVE_INFINITY, "3", null]) {
      expect(isValidSks(invalid)).toBe(false);
    }
  });

  it("melakukan clampSks secara aman ke rentang integer 1..6", () => {
    expect(clampSks(0)).toBe(1);
    expect(clampSks(-5)).toBe(1);
    expect(clampSks(7)).toBe(6);
    expect(clampSks(2.6)).toBe(3);
    expect(clampSks(Number.NaN, 3)).toBe(3);
    expect(clampSks("invalid", 4)).toBe(4);
  });
});

describe("perhitungan IP semester dan IPK kumulatif", () => {
  it("memenuhi kriteria uji hitung spesifikasi: Semester A 3.55, Semester B 2.30, IPK 3.13", () => {
    const semesterA: CalculatorSemester = {
      id: "sem-a",
      name: "Semester A",
      courses: [
        { id: "a1", name: "Matkul 1", sks: 4, grade: "A" },
        { id: "a2", name: "Matkul 2", sks: 3, grade: "B" },
        { id: "a3", name: "Matkul 3", sks: 3, grade: "AB" },
      ],
    };

    const semesterB: CalculatorSemester = {
      id: "sem-b",
      name: "Semester B",
      courses: [
        { id: "b1", name: "Matkul 4", sks: 2, grade: "C" },
        { id: "b2", name: "Matkul 5", sks: 3, grade: "BC" },
      ],
    };

    const summaryA = calculateSemesterSummary(semesterA.courses);
    const summaryB = calculateSemesterSummary(semesterB.courses);
    const cumulative = calculateCumulativeSummary([semesterA, semesterB]);

    expect(summaryA.totalSks).toBe(10);
    expect(summaryA.totalQualityPoints).toBe(35.5);
    expect(summaryA.formattedIp).toBe("3.55");

    expect(summaryB.totalSks).toBe(5);
    expect(summaryB.totalQualityPoints).toBe(11.5);
    expect(summaryB.formattedIp).toBe("2.30");

    expect(cumulative.totalSks).toBe(15);
    expect(cumulative.totalQualityPoints).toBe(47);
    expect(cumulative.formattedIpk).toBe("3.13");
    // Pastikan bukan rata-rata IP ((3.55 + 2.30) / 2 = 2.93)
    expect(cumulative.formattedIpk).not.toBe("2.93");
  });

  it("menampilkan '-' ketika total SKS bernilai 0", () => {
    const emptySem = calculateSemesterSummary([]);
    expect(emptySem.totalSks).toBe(0);
    expect(emptySem.ip).toBeNull();
    expect(emptySem.formattedIp).toBe("-");

    const emptyCumulative = calculateCumulativeSummary([
      { id: "sem-1", name: "Semester 1", courses: [] },
    ]);
    expect(emptyCumulative.totalSks).toBe(0);
    expect(emptyCumulative.ipk).toBeNull();
    expect(emptyCumulative.formattedIpk).toBe("-");
    expect(formatGpa(null)).toBe("-");
  });

  it("menampilkan '0.00' ketika semua nilai E dengan SKS > 0", () => {
    const courses: CalculatorCourse[] = [
      { id: "c1", name: "Kalkulus", sks: 4, grade: "E" },
    ];
    const summary = calculateSemesterSummary(courses);
    expect(summary.totalSks).toBe(4);
    expect(summary.ip).toBe(0);
    expect(summary.formattedIp).toBe("0.00");
  });

  it("mengabaikan baris dengan SKS di luar 1..6 saat menghitung", () => {
    const courses = [
      { id: "c1", name: "Valid", sks: 3, grade: "B" },
      { id: "c2", name: "Invalid 0", sks: 0, grade: "A" },
      { id: "c3", name: "Invalid 7", sks: 7, grade: "A" },
      { id: "c4", name: "Invalid desimal", sks: 2.5, grade: "A" },
    ] as CalculatorCourse[];

    const summary = calculateSemesterSummary(courses);
    expect(summary.totalSks).toBe(3);
    expect(summary.formattedIp).toBe("3.00");
  });
});

describe("preset fakultas & jalur alternatif STEI-K (IF vs STI)", () => {
  it("mengisi STEI-K dengan TPB, Semester 2 IF, dan Semester 2 STI bernilai awal A", () => {
    const state = createInitialFacultyState("STEI-K");

    expect(state.faculty).toBe("STEI-K");
    expect(state.selectedTrack).toBe("IF");
    expect(state.semesters).toHaveLength(3);

    const [tpb, sem2If, sem2Sti] = state.semesters;
    expect(tpb.id).toBe("sem-1-tpb");
    expect(tpb.courses).toHaveLength(8);
    expect(calculateSemesterSummary(tpb.courses).totalSks).toBe(18);
    expect(tpb.courses.every((c) => c.grade === "A")).toBe(true);

    expect(sem2If.id).toBe("sem-2-if");
    expect(sem2If.track).toBe("IF");
    expect(sem2If.courses).toHaveLength(7);
    expect(calculateSemesterSummary(sem2If.courses).totalSks).toBe(18);
    expect(sem2If.courses.every((c) => c.grade === "A")).toBe(true);

    expect(sem2Sti.id).toBe("sem-2-sti");
    expect(sem2Sti.track).toBe("STI");
    expect(sem2Sti.courses).toHaveLength(8);
    expect(calculateSemesterSummary(sem2Sti.courses).totalSks).toBe(18);
    expect(sem2Sti.courses.every((c) => c.grade === "A")).toBe(true);
  });

  it("hanya menghitung TPB + jalur terpilih + semester tambahan untuk IPK STEI-K", () => {
    let state = createInitialFacultyState("STEI-K");

    // Turunkan semua nilai Semester 2 IF jadi B (3.0) dan Semester 2 STI jadi C (2.0)
    state = {
      ...state,
      semesters: state.semesters.map((sem) => {
        if (sem.id === "sem-2-if") {
          return {
            ...sem,
            courses: sem.courses.map((c) => ({ ...c, grade: "B" as const })),
          };
        }
        if (sem.id === "sem-2-sti") {
          return {
            ...sem,
            courses: sem.courses.map((c) => ({ ...c, grade: "C" as const })),
          };
        }
        return sem;
      }),
    };

    // Jalur IF: TPB (18*4 = 72) + Sem 2 IF (18*3 = 54) => 126 / 36 = 3.50
    const ipkIf = calculateCumulativeSummary(state.semesters, "IF");
    expect(ipkIf.totalSks).toBe(36);
    expect(ipkIf.formattedIpk).toBe("3.50");
    expect(ipkIf.includedSemesterIds).toEqual(["sem-1-tpb", "sem-2-if"]);

    // Jalur STI: TPB (18*4 = 72) + Sem 2 STI (18*2 = 36) => 108 / 36 = 3.00
    const ipkSti = calculateCumulativeSummary(state.semesters, "STI");
    expect(ipkSti.totalSks).toBe(36);
    expect(ipkSti.formattedIpk).toBe("3.00");
    expect(ipkSti.includedSemesterIds).toEqual(["sem-1-tpb", "sem-2-sti"]);

    // Tambah semester tambahan (Semester 3) dengan 5 SKS nilai AB (17.5 poin)
    state = addSemester(state, { id: "sem-3" });
    expect(state.semesters.at(-1)?.name).toBe("Semester 3");
    state = addCourseToSemester(state, "sem-3", {
      id: "c-extra",
      name: "Struktur Data",
      sks: 5,
      grade: "AB",
    });

    // Jalur STI + Semester 3: (72 + 36 + 17.5) / (18 + 18 + 5) = 125.5 / 41 = 3.06097 -> 3.06
    const ipkStiWithExtra = calculateCumulativeSummary(state.semesters, "STI");
    expect(ipkStiWithExtra.totalSks).toBe(41);
    expect(ipkStiWithExtra.formattedIpk).toBe("3.06");
    expect(ipkStiWithExtra.includedSemesterIds).toEqual([
      "sem-1-tpb",
      "sem-2-sti",
      "sem-3",
    ]);
  });

  it("memulai fakultas non-STEI-K dari satu semester kosong", () => {
    const state = createInitialFacultyState("FTI");
    expect(state.faculty).toBe("FTI");
    expect(state.semesters).toHaveLength(1);
    expect(state.semesters[0].name).toBe("Semester 1");
    expect(state.semesters[0].courses).toHaveLength(0);

    const cumulative = calculateCumulativeSummary(state.semesters, state.selectedTrack);
    expect(cumulative.formattedIpk).toBe("-");
  });
});

describe("operasi mutasi state kalkulator", () => {
  it("mendukung tambah, ubah, dan hapus mata kuliah serta tambah dan hapus semester", () => {
    let state = createInitialFacultyState("FMIPA");
    state = addCourseToSemester(state, "sem-1", {
      id: "m1",
      name: "Kalkulus",
      sks: 4,
      grade: "AB",
    });
    expect(state.semesters[0].courses).toHaveLength(1);

    state = updateCourseInSemester(state, "sem-1", "m1", {
      name: "Kalkulus IA",
      sks: 3,
      grade: "B",
    });
    expect(state.semesters[0].courses[0]).toMatchObject({
      name: "Kalkulus IA",
      sks: 3,
      grade: "B",
    });

    state = removeCourseFromSemester(state, "sem-1", "m1");
    expect(state.semesters[0].courses).toHaveLength(0);

    // Tidak boleh hapus semester satu-satunya
    expect(canRemoveSemester(state, "sem-1")).toBe(false);

    // Tambah semester baru -> Semester 2
    state = addSemester(state, { id: "sem-2" });
    expect(state.semesters).toHaveLength(2);
    expect(state.semesters[1].name).toBe("Semester 2");
    expect(state.activeSemesterId).toBe("sem-2");
    expect(canRemoveSemester(state, "sem-2")).toBe(true);

    // Hapus semester aktif -> pindah kembali ke sem-1
    state = removeSemester(state, "sem-2");
    expect(state.semesters).toHaveLength(1);
    expect(state.activeSemesterId).toBe("sem-1");
  });

  it("melindungi semester bawaan STEI-K dan mengalihkan tab aktif saat ganti jalur", () => {
    let state = createInitialFacultyState("STEI-K");
    expect(canRemoveSemester(state, "sem-1-tpb")).toBe(false);
    expect(canRemoveSemester(state, "sem-2-if")).toBe(false);
    expect(canRemoveSemester(state, "sem-2-sti")).toBe(false);

    state = { ...state, activeSemesterId: "sem-2-if" };
    state = setSelectedTrack(state, "STI");
    expect(state.selectedTrack).toBe("STI");
    expect(state.activeSemesterId).toBe("sem-2-sti");
  });
});

describe("ketahanan parsing localStorage terhadap data rusak", () => {
  it("mengembalikan null tanpa error untuk input rusak atau tidak valid", () => {
    const brokenInputs: Array<string | null> = [
      null,
      "",
      "{broken-json",
      "null",
      "[]",
      "123",
      '"halo"',
      "{}",
      JSON.stringify({ version: 1, activeFaculty: "STEI-K", byFaculty: null }),
      JSON.stringify({
        version: 1,
        activeFaculty: "TIDAK-ADA",
        byFaculty: { "TIDAK-ADA": { semesters: [] } },
      }),
      JSON.stringify({
        version: 1,
        activeFaculty: "STEI-K",
        byFaculty: { "STEI-K": { semesters: [] } },
      }),
    ];

    for (const input of brokenInputs) {
      expect(() => parseCalculatorStorage(input)).not.toThrow();
      expect(parseCalculatorStorage(input)).toBeNull();
    }
  });

  it("membersihkan entri course rusak dan menjaga data valid tanpa error", () => {
    const dirtyJson = JSON.stringify({
      version: 1,
      activeFaculty: "STEI-K",
      savedAt: "2026-12-05T12:00:00.000Z",
      byFaculty: {
        "STEI-K": {
          faculty: "STEI-K",
          selectedTrack: "JALUR-SALAH",
          activeSemesterId: "id-hilang",
          semesters: [
            {
              id: "sem-1-tpb",
              name: "Semester 1 (TPB)",
              courses: [
                { id: "ok-1", name: "Matematika I", sks: 4, grade: "A" },
                { id: "clamp-sks", name: "SKS Kebesaran", sks: 12, grade: "B" },
                { id: "bad-grade", name: "Nilai Salah", sks: 3, grade: "Z" },
                { id: "bad-sks", name: "SKS String", sks: "tiga", grade: "A" },
                null,
              ],
            },
          ],
        },
      },
    });

    const parsed = parseCalculatorStorage(dirtyJson);
    expect(parsed).not.toBeNull();

    const steik = parsed?.byFaculty["STEI-K"];
    expect(steik?.selectedTrack).toBe("IF");
    expect(steik?.activeSemesterId).toBe("sem-1-tpb");
    expect(steik?.semesters[0].isLocked).toBe(true);
    expect(steik?.semesters[0].courses).toEqual([
      { id: "ok-1", code: undefined, name: "Matematika I", sks: 4, grade: "A" },
      { id: "clamp-sks", code: undefined, name: "SKS Kebesaran", sks: 6, grade: "B" },
    ]);
  });

  it("mempertahankan data setelah serialisasi dan pemuatan ulang", () => {
    let steik = createInitialFacultyState("STEI-K");
    steik = updateCourseInSemester(steik, "sem-1-tpb", "sem-1-tpb-MA1101", {
      grade: "AB",
    });
    steik = setSelectedTrack(steik, "STI");
    steik = addSemester(steik, { id: "sem-3", name: "Semester 3" });
    steik = addCourseToSemester(steik, "sem-3", {
      id: "c-301",
      name: "Basis Data",
      sks: 3,
      grade: "A",
    });

    const payload: CalculatorStoragePayload = {
      version: CALCULATOR_STORAGE_VERSION,
      activeFaculty: "STEI-K",
      byFaculty: { "STEI-K": steik },
      savedAt: "2026-12-05T12:30:00.000Z",
    };

    const raw = serializeCalculatorStorage(payload);
    const restored = parseCalculatorStorage(raw);

    expect(restored).toEqual(payload);
  });
});
