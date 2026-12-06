import { NextResponse } from "next/server";
import {
  FACULTY_CODES,
  getProgramOptionsForFaculty,
  type FacultyCode,
} from "@/data/faculties";
import {
  sanitizeSelfProfilePatch,
  syncOwnFacultyMajorAccessTags,
} from "@/lib/auth";
import {
  getCurrentSessionUser,
  loadTagCatalogFromSupabase,
  parseAccessTagsJson,
  rowToAuthUser,
  rowToMemberItem,
  type ProfileRow,
} from "@/lib/authServer";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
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
    const adminClient = getSupabaseAdminClient();
    const [{ data: currentProfile }, catalog] = await Promise.all([
      adminClient
        .from("profiles")
        .select("faculty, access_tags")
        .eq("id", sessionUser.id)
        .maybeSingle(),
      loadTagCatalogFromSupabase(),
    ]);

    const rawFaculty = String(currentProfile?.faculty ?? "STEI-K");
    const ownFaculty: FacultyCode = (FACULTY_CODES as readonly string[]).includes(
      rawFaculty,
    )
      ? (rawFaculty as FacultyCode)
      : "STEI-K";
    const allowedMajors = getProgramOptionsForFaculty(ownFaculty);
    const allowedSlugs = catalog.map((t) => t.slug);
    const patch = sanitizeSelfProfilePatch(body, allowedSlugs, allowedMajors);

    const dbPatch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (patch.name !== undefined) dbPatch.name = patch.name;
    if (patch.major !== undefined) {
      dbPatch.major = patch.major;
      const currentAccessTags = parseAccessTagsJson(currentProfile?.access_tags);
      dbPatch.access_tags = syncOwnFacultyMajorAccessTags(
        currentAccessTags,
        ownFaculty,
        patch.major,
      );
    }
    if (patch.quote !== undefined) dbPatch.quote = patch.quote;
    if (patch.bio !== undefined) dbPatch.bio = patch.bio;
    if (patch.photoUrl !== undefined) dbPatch.photo_url = patch.photoUrl;
    if (patch.bgColor !== undefined) dbPatch.bg_color = patch.bgColor;
    if (patch.bgImageUrl !== undefined) dbPatch.bg_image_url = patch.bgImageUrl;
    if (patch.profileUrl !== undefined) dbPatch.profile_url = patch.profileUrl;
    if (patch.profileLabel !== undefined) dbPatch.profile_label = patch.profileLabel;
    if (patch.instagram !== undefined) dbPatch.instagram = patch.instagram;
    if (patch.lineId !== undefined) dbPatch.line_id = patch.lineId;
    if (patch.cosmeticTags !== undefined) dbPatch.cosmetic_tags = patch.cosmeticTags;

    const { data: updated, error } = await adminClient
      .from("profiles")
      .update(dbPatch)
      .eq("id", sessionUser.id)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: "Gagal menyimpan pembaruan profil." },
        { status: 500 },
      );
    }

    const row = updated as ProfileRow;
    return NextResponse.json({
      ok: true,
      user: rowToAuthUser(row),
      member: rowToMemberItem(row),
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan pembaruan profil tidak valid." },
      { status: 400 },
    );
  }
}
