import { NextResponse } from "next/server";
import { rowToAuthUser, SESSION_COOKIE, type ProfileRow } from "@/lib/authServer";
import {
  DUMP_ADMIN_COOKIE,
  getAllowedAdminEmails,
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

  try {
    const body = (await request.json()) as {
      email?: unknown;
      password?: unknown;
      expectedRole?: unknown;
    };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const expectedRole =
      body.expectedRole === "admin" || body.expectedRole === "anggota"
        ? body.expectedRole
        : undefined;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 },
      );
    }

    const anonClient = getSupabaseAnonClient();
    const { data, error } = await anonClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.session?.access_token || !data.user) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 },
      );
    }

    const adminClient = getSupabaseAdminClient();
    const { data: existingProfile } = await adminClient
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .maybeSingle();

    const allowlist = getAllowedAdminEmails();
    const isEnvAdmin =
      allowlist.length > 0 ? allowlist.includes(email) : !existingProfile;

    let profile = existingProfile as ProfileRow | null;

    if (profile && isEnvAdmin && profile.role !== "admin") {
      const { data: promoted } = await adminClient
        .from("profiles")
        .update({ role: "admin", updated_at: new Date().toISOString() })
        .eq("id", data.user.id)
        .select("*")
        .single();
      if (promoted) {
        profile = promoted as ProfileRow;
      }
    }

    if (!profile) {
      const rawMetaName =
        typeof data.user.user_metadata?.name === "string"
          ? data.user.user_metadata.name.trim()
          : "";
      const emailPrefix = email.split("@")[0]?.trim() || "Anggota";
      const displayName =
        rawMetaName ||
        `${emailPrefix.charAt(0).toUpperCase()}${emailPrefix.slice(1)}`;
      const fallbackRole = isEnvAdmin ? "admin" : "anggota";
      const { data: inserted } = await adminClient
        .from("profiles")
        .upsert(
          {
            id: data.user.id,
            email,
            role: fallbackRole,
            member_id: `${fallbackRole}-2026-${data.user.id.slice(0, 8)}`,
            name: displayName.slice(0, 80),
            year: 2026,
            academic_status: "Mahasiswa",
            role_type: isEnvAdmin ? "pj" : "anggota",
            faculty: "STEI-K",
            major: "Teknik Informatika",
            quote: "Salam kenal dari anggota Ikasatu ITB.",
            bio: isEnvAdmin
              ? "Penanggung Jawab & Admin IKASATU ITB Angkatan 2026."
              : "Anggota IKASATU ITB Angkatan 2026.",
            bg_color: "#524352",
            cosmetic_tags: [],
            access_tags: [],
          },
          { onConflict: "id" },
        )
        .select("*")
        .single();
      if (inserted) {
        profile = inserted as ProfileRow;
      }
    }

    const authUser = profile
      ? rowToAuthUser(profile)
      : {
          id: data.user.id,
          email,
          role: isEnvAdmin ? ("admin" as const) : ("anggota" as const),
          memberId: `${isEnvAdmin ? "admin" : "anggota"}-2026-${data.user.id.slice(0, 8)}`,
          name: email.split("@")[0] || "Anggota",
          cosmeticTags: [],
          accessTags: [],
        };

    if (expectedRole === "admin" && authUser.role !== "admin") {
      return NextResponse.json(
        {
          error:
            "Akun ini tidak memiliki akses Admin. Silakan masuk lewat opsi Anggota Ikasatu ITB.",
        },
        { status: 403 },
      );
    }

    const response = NextResponse.json({
      ok: true,
      user: authUser,
    });

    const cookieOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    };

    response.cookies.set(SESSION_COOKIE, data.session.access_token, cookieOpts);
    if (authUser.role === "admin") {
      response.cookies.set(DUMP_ADMIN_COOKIE, data.session.access_token, cookieOpts);
    } else {
      response.cookies.set(DUMP_ADMIN_COOKIE, "", { ...cookieOpts, maxAge: 0 });
    }

    return response;
  } catch {
    return NextResponse.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 },
    );
  }
}
