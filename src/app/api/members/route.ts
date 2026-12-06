import { NextResponse } from "next/server";
import { members as SEED_MEMBERS } from "@/data/members";
import { DEFAULT_COSMETIC_TAGS } from "@/lib/auth";
import {
  loadTagCatalogFromSupabase,
  rowToMemberItem,
  type ProfileRow,
} from "@/lib/authServer";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      members: SEED_MEMBERS,
      tagCatalog: DEFAULT_COSMETIC_TAGS,
    });
  }

  try {
    const adminClient = getSupabaseAdminClient();
    const [{ data, error }, tagCatalog] = await Promise.all([
      adminClient
        .from("profiles")
        .select("*")
        .order("year", { ascending: false })
        .order("role_type", { ascending: false }),
      loadTagCatalogFromSupabase(),
    ]);

    if (error) {
      return NextResponse.json(
        { error: "Gagal mengambil data anggota." },
        { status: 500 },
      );
    }

    const mapped = ((data ?? []) as ProfileRow[]).map(rowToMemberItem);
    return NextResponse.json({
      configured: true,
      members: mapped.length > 0 ? mapped : SEED_MEMBERS,
      tagCatalog,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghubungi database anggota." },
      { status: 500 },
    );
  }
}
