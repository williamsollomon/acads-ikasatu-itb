import { NextResponse } from "next/server";
import {
  FACULTY_CODES,
  getProgramOptionsForFaculty,
  type FacultyCode,
} from "@/data/faculties";
import {
  sanitizeSelfProfilePatch,
  syncOwnFacultyAccessTags,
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
    const previousFaculty: FacultyCode = (FACULTY_CODES as readonly string[]).includes(
      rawFaculty,
    )
      ? (rawFaculty as FacultyCode)
      : "STEI-K";
    const allowedMajors = getProgramOptionsForFaculty(previousFaculty);
    const allowedSlugs = catalog.map((t) => t.slug);
    const patch = sanitizeSelfProfilePatch(body, allowedSlugs, allowedMajors);

    const targetFaculty: FacultyCode = patch.faculty ?? previousFaculty;
    const facultyChanged = targetFaculty !== previousFaculty;
    const effectiveMajor =
      patch.major ??
      (facultyChanged ? getProgramOptionsForFaculty(targetFaculty)[0] ?? "" : undefined);

    const dbPatch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (patch.name !== undefined) dbPatch.name = patch.name;
    if (patch.faculty !== undefined) dbPatch.faculty = patch.faculty;
    if (effectiveMajor !== undefined) dbPatch.major = effectiveMajor;
    if (patch.faculty !== undefined || effectiveMajor !== undefined) {
      const currentAccessTags = parseAccessTagsJson(currentProfile?.access_tags);
      dbPatch.access_tags = syncOwnFacultyAccessTags(
        currentAccessTags,
        previousFaculty,
        targetFaculty,
        effectiveMajor ?? "",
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

    let updated: unknown = null;
    let error: unknown = null;

    if (!currentProfile) {
      const resolvedMajor =
        effectiveMajor ?? getProgramOptionsForFaculty(targetFaculty)[0] ?? "Teknik Informatika";
      const upsertPayload = {
        id: sessionUser.id,
        email: sessionUser.email,
        role: sessionUser.role,
        member_id: sessionUser.memberId,
        name: patch.name ?? sessionUser.name,
        year: 2026,
        academic_status: "Mahasiswa",
        role_type: sessionUser.role === "admin" ? "pj" : "anggota",
        faculty: targetFaculty,
        major: resolvedMajor,
        quote: patch.quote ?? "Salam kenal dari anggota Ikasatu ITB.",
        bio:
          patch.bio ??
          (sessionUser.role === "admin"
            ? "Penanggung Jawab & Admin IKASATU ITB Angkatan 2026."
            : "Anggota IKASATU ITB Angkatan 2026."),
        photo_url: patch.photoUrl ?? null,
        bg_color: patch.bgColor ?? "#524352",
        bg_image_url: patch.bgImageUrl ?? null,
        profile_url: patch.profileUrl ?? null,
        profile_label: patch.profileLabel ?? null,
        instagram: patch.instagram ?? null,
        line_id: patch.lineId ?? null,
        cosmetic_tags: patch.cosmeticTags ?? [],
        access_tags: syncOwnFacultyAccessTags(
          [],
          previousFaculty,
          targetFaculty,
          resolvedMajor,
        ),
        updated_at: new Date().toISOString(),
      };
      const res = await adminClient
        .from("profiles")
        .upsert(upsertPayload, { onConflict: "id" })
        .select("*")
        .single();
      updated = res.data;
      error = res.error;
    } else {
      const res = await adminClient
        .from("profiles")
        .update(dbPatch)
        .eq("id", sessionUser.id)
        .select("*")
        .single();
      updated = res.data;
      error = res.error;
    }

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
