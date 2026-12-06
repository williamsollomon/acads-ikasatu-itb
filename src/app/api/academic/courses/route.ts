import { NextResponse } from "next/server";
import type { FacultyCode } from "@/data/faculties";
import { canManageFacultyAccess } from "@/lib/auth";
import { getCurrentSessionUser } from "@/lib/authServer";
import { validateCourseInput, type CustomCourseRecord } from "@/lib/contentStore";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

interface CourseRow {
  id: string;
  faculty: string;
  semester_label: string;
  code: string;
  name: string;
  sks: number;
  description: string;
  drive_url: string | null;
}

function mapCourseRow(row: CourseRow): CustomCourseRecord {
  return {
    id: row.id,
    faculty: row.faculty as FacultyCode,
    semesterLabel: row.semester_label,
    code: row.code,
    name: row.name,
    sks: row.sks,
    description: row.description,
    driveUrl: row.drive_url,
  };
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ configured: false, courses: [] });
  }

  try {
    const adminClient = getSupabaseAdminClient();
    const { data, error } = await adminClient
      .from("academic_courses")
      .select("id, faculty, semester_label, code, name, sks, description, drive_url")
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json(
        { error: "Gagal memuat daftar mata kuliah tambahan." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      configured: true,
      courses: ((data ?? []) as CourseRow[]).map(mapCourseRow),
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghubungi server pustaka." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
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
    const validation = validateCourseInput(body);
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
    const editId = typeof body.id === "string" ? body.id.trim() : "";

    if (editId) {
      const { data: existing } = await adminClient
        .from("academic_courses")
        .select("id, faculty")
        .eq("id", editId)
        .maybeSingle();

      if (
        existing &&
        !canManageFacultyAccess(sessionUser, existing.faculty as FacultyCode)
      ) {
        return NextResponse.json(
          { error: "Tidak berhak mengubah materi fakultas lain." },
          { status: 403 },
        );
      }

      if (existing) {
        const { data: updated, error } = await adminClient
          .from("academic_courses")
          .update({
            faculty: validation.data.faculty,
            semester_label: validation.data.semesterLabel,
            code: validation.data.code,
            name: validation.data.name,
            sks: validation.data.sks,
            description: validation.data.description,
            drive_url: validation.data.driveUrl,
            updated_by: sessionUser.id,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editId)
          .select("*")
          .single();

        if (error || !updated) {
          return NextResponse.json(
            { error: "Gagal memperbarui mata kuliah." },
            { status: 500 },
          );
        }

        return NextResponse.json({
          ok: true,
          course: mapCourseRow(updated as CourseRow),
        });
      }
    }

    const { data: inserted, error } = await adminClient
      .from("academic_courses")
      .insert({
        faculty: validation.data.faculty,
        semester_label: validation.data.semesterLabel,
        code: validation.data.code,
        name: validation.data.name,
        sks: validation.data.sks,
        description: validation.data.description,
        drive_url: validation.data.driveUrl,
        updated_by: sessionUser.id,
      })
      .select("*")
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { error: "Gagal menambahkan mata kuliah baru." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { ok: true, course: mapCourseRow(inserted as CourseRow) },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Permintaan materi kuliah tidak valid." },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request) {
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

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim() ?? "";
  if (!id) {
    return NextResponse.json({ error: "ID materi wajib diisi." }, { status: 400 });
  }

  const adminClient = getSupabaseAdminClient();
  const { data: existing } = await adminClient
    .from("academic_courses")
    .select("id, faculty")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json(
      { error: "Materi tidak ditemukan." },
      { status: 404 },
    );
  }

  if (!canManageFacultyAccess(sessionUser, existing.faculty as FacultyCode)) {
    return NextResponse.json(
      { error: "Kamu tidak memiliki akses untuk menghapus materi fakultas ini." },
      { status: 403 },
    );
  }

  const { error } = await adminClient.from("academic_courses").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: "Gagal menghapus materi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
