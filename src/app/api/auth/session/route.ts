import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/authServer";
import { isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return NextResponse.json({
      configured: false,
      user: null,
    });
  }

  const user = await getCurrentSessionUser();
  return NextResponse.json({
    configured: true,
    user,
  });
}
