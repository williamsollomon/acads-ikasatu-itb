import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  DUMP_ADMIN_COOKIE,
  getAllowedAdminEmails,
  getSupabaseAnonClient,
  isSupabaseConfigured,
  verifyAdminAccessToken,
} from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return NextResponse.json({ configured: false, authenticated: false });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(DUMP_ADMIN_COOKIE)?.value;
  const session = await verifyAdminAccessToken(token);

  return NextResponse.json({
    configured: true,
    authenticated: session.ok,
    email: session.email ?? null,
  });
}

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
    };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 },
      );
    }

    const allowlist = getAllowedAdminEmails();
    if (allowlist.length > 0 && !allowlist.includes(email)) {
      return NextResponse.json(
        { error: "Akun ini tidak terdaftar sebagai admin moderasi." },
        { status: 403 },
      );
    }

    const anonClient = getSupabaseAnonClient();
    const { data, error } = await anonClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.session?.access_token) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 },
      );
    }

    const response = NextResponse.json({
      ok: true,
      email: data.user?.email ?? email,
    });

    response.cookies.set(DUMP_ADMIN_COOKIE, data.session.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 6,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(DUMP_ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
