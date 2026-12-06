import { NextResponse } from "next/server";
import type { FacultyCode, StudyProgram } from "@/data/faculties";
import { canManageFacultyAccess } from "@/lib/auth";
import { getCurrentSessionUser } from "@/lib/authServer";
import {
  validateFacultyProfileInput,
  type FacultyOverrideRecord,
} from "@/lib/contentStore";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

interface FacultyProfileRow {
  faculty: string;
  full_name: string;
  description: string | null;
  official_url: string | null;
  programs: unknown;
}

function mapFacultyRow(row: FacultyProfileRow): FacultyOverrideRecord {
  const programs: StudyProgram[] = Array.isArray(row.programs)
    ? row.programs
        .filter((p): p is { name: string; officialUrl?: string } =>
          Boolean(p && typeof p === "object" && typeof (p as { name?: unknown }).name === "string"),
        )
        .map((p) => ({
          name: p.name,
          officialUrl:
            typeof p.officialUrl === "string" && p.officialUrl.trim()
              ? p.officialUrl.trim()
              : "https://itb.ac.id/",
        }))
    : [];

  return {
    faculty: row.faculty as FacultyCode,
    fullName: row.full_name,
    description: row.description,
    officialUrl: row.official_url,
    programs,
  };
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ configured: false, overrides: [] });
  }

  try {
    const adminClient = getSupabaseAdminClient();
    const { data, error } = await adminClient
      .from("faculty_profiles")
      .select("faculty, full_name, description, official_url, programs");

    if (error) {
      return NextResponse.json(
        { error: "Gagal memuat info fakultas tambahan." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      configured: true,
      overrides: ((data ?? []) as FacultyProfileRow[]).map(mapFacultyRow),
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghubungi server info fakultas." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }

  const sessionUser = await getCurrentSessionUser();
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu." },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const validation = validateFacultyProfileInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    if (!canManageFacultyAccess(sessionUser, validation.data.faculty)) {
      return NextResponse.json(
        {
          error: `Kamu tidak memiliki akses ke fakultas ${validation.data.faculty}.`,
        },
        { status: 403 },
      );
    }

    const adminClient = getSupabaseAdminClient();
    const { data: saved, error } = await adminClient
      .from("faculty_profiles")
      .upsert(
        {
          faculty: validation.data.faculty,
          full_name: validation.data.fullName,
          description: validation.data.description,
          official_url: validation.data.officialUrl,
          programs: validation.data.programs,
          updated_by: sessionUser.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "faculty" },
      )
      .select("*")
      .single();

    if (error || !saved) {
      return NextResponse.json(
        { error: "Gagal menyimpan pengenalan fakultas." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      override: mapFacultyRow(saved as FacultyProfileRow),
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan pembaruan fakultas tidak valid." },
      { status: 400 },
    );
  }
}
