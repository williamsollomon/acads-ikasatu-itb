"use client";

import { useEffect, useState } from "react";
import { FACULTY_CODES, type FacultyCode } from "@/data/faculties";
import { LibrarySection } from "@/components/academic/LibrarySection";
import { FacultyInfoSection } from "@/components/academic/FacultyInfoSection";

const FACULTY_STORAGE_KEY = "acads-ikasatu-last-faculty";

function isValidFacultyCode(value: string | null): value is FacultyCode {
  return Boolean(value && (FACULTY_CODES as readonly string[]).includes(value));
}

export function AcademicWorkspace() {
  const [selectedFaculty, setSelectedFaculty] = useState<FacultyCode>("STEI-K");

  // Membaca pilihan fakultas terakhir dari localStorage secara aman
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FACULTY_STORAGE_KEY);
      if (isValidFacultyCode(saved)) {
        setSelectedFaculty(saved);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia atau diblokir
    }
  }, []);

  function handleSelectFaculty(code: FacultyCode) {
    setSelectedFaculty(code);
    try {
      window.localStorage.setItem(FACULTY_STORAGE_KEY, code);
    } catch {
      // Abaikan jika localStorage tidak bisa ditulis
    }
  }

  return (
    <>
      <LibrarySection
        selectedFaculty={selectedFaculty}
        onSelectFaculty={handleSelectFaculty}
      />
      <FacultyInfoSection
        selectedFaculty={selectedFaculty}
        onSelectFaculty={handleSelectFaculty}
      />
    </>
  );
}
