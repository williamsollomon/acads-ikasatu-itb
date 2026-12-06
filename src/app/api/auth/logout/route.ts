import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/authServer";
import { DUMP_ADMIN_COOKIE } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  const clearOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
  response.cookies.set(SESSION_COOKIE, "", clearOpts);
  response.cookies.set(DUMP_ADMIN_COOKIE, "", clearOpts);
  return response;
}
