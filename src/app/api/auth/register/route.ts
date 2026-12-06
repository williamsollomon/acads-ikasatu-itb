import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { FACULTY_CODES, type FacultyCode } from "@/data/faculties";
import { buildInitialAccessTagsForMember } from "@/lib/auth";
import { rowToAuthUser, SESSION_COOKIE, type ProfileRow } from "@/lib/authServer";
import {
  getSupabaseAdminClient,
  getSupabaseAnonClient,
  isSupabaseConfigured,
} from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi pada .env.local." },
      { status: 503 },
    );
  }

  const configuredInvite = process.env.IKASATU_INVITE_CODE?.trim();
  if (!configuredInvite) {
    return NextResponse.json(
      {
        error:
          "Pendaftaran mandiri belum dibuka karena IKASATU_INVITE_CODE belum diatur admin.",
      },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json()) as {
      inviteCode?: unknown;
      name?: unknown;
      year?: unknown;
      faculty?: unknown;
      major?: unknown;
      email?: unknown;
      password?: unknown;
    };

    const inviteCode =
      typeof body.inviteCode === "string" ? body.inviteCode.trim() : "";
    if (inviteCode !== configuredInvite) {
      return NextResponse.json(
        { error: "Kode undangan Ikasatu tidak valid." },
        { status: 403 },
      );
    }

    const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const major = typeof body.major === "string" ? body.major.trim().slice(0, 80) : "";
    const yearNum = body.year !== undefined ? Number(body.year) : 2026;
    const facultyRaw = typeof body.faculty === "string" ? body.faculty.trim() : "STEI-K";
    const faculty: FacultyCode = (FACULTY_CODES as readonly string[]).includes(
      facultyRaw,
    )
      ? (facultyRaw as FacultyCode)
      : "STEI-K";

    if (!name || !email || password.length < 6 || !Number.isInteger(yearNum) || yearNum < 1950 || yearNum > 2100) {
      return NextResponse.json(
        {
          error:
            "Lengkapi nama, email, serta kata sandi minimal 6 karakter.",
        },
        { status: 400 },
      );
    }

    const adminClient = getSupabaseAdminClient();
    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name },
      });

    if (createError || !created.user) {
      return NextResponse.json(
        {
          error:
            createError?.message ||
            "Gagal membuat akun. Pastikan email belum terdaftar.",
        },
        { status: 400 },
      );
    }

    const memberId = `anggota-${yearNum}-${randomUUID().slice(0, 8)}`;
    const initialAccessTags = buildInitialAccessTagsForMember(faculty, major);
    const { data: insertedProfile, error: profileError } = await adminClient
      .from("profiles")
      .insert({
        id: created.user.id,
        email,
        role: "anggota",
        member_id: memberId,
        name,
        year: yearNum,
        academic_status: "Mahasiswa",
        role_type: "anggota",
        faculty,
        major: major || "Belum diisi",
        quote: "Salam kenal dari anggota Ikasatu ITB.",
        bio: `Anggota ${faculty} angkatan ${yearNum}.`,
        bg_color: "#524352",
        cosmetic_tags: [],
        access_tags: initialAccessTags,
      })
      .select("*")
      .single();

    if (profileError || !insertedProfile) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      return NextResponse.json(
        { error: "Gagal menyimpan profil anggota baru." },
        { status: 500 },
      );
    }

    const anonClient = getSupabaseAnonClient();
    const { data: signedIn } = await anonClient.auth.signInWithPassword({
      email,
      password,
    });

    const response = NextResponse.json(
      {
        ok: true,
        user: rowToAuthUser(insertedProfile as ProfileRow),
      },
      { status: 201 },
    );

    if (signedIn.session?.access_token) {
      response.cookies.set(SESSION_COOKIE, signedIn.session.access_token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
    }

    return response;
  } catch {
    return NextResponse.json(
      { error: "Permintaan pendaftaran tidak valid." },
      { status: 400 },
    );
  }
}
