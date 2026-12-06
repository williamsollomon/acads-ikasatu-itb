import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { FACULTY_CODES } from "@/data/faculties";
import { isAdmin, slugifyTagLabel, type CosmeticTagTone } from "@/lib/auth";
import {
  getCurrentSessionUser,
  parseAccessTagsJson,
  rowToMemberItem,
  type ProfileRow,
} from "@/lib/authServer";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

const ALLOWED_TONES = new Set<CosmeticTagTone>([
  "rose",
  "amber",
  "blue",
  "slate",
  "emerald",
  "stone",
]);

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }

  const sessionUser = await getCurrentSessionUser();
  if (!isAdmin(sessionUser)) {
    return NextResponse.json(
      { error: "Hanya admin yang dapat mengelola anggota dan tag." },
      { status: 403 },
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const adminClient = getSupabaseAdminClient();

    if (body.kind === "tag") {
      const label = typeof body.label === "string" ? body.label.trim().slice(0, 32) : "";
      const slug = slugifyTagLabel(label);
      const toneRaw = String(body.tone ?? "stone") as CosmeticTagTone;
      const tone: CosmeticTagTone = ALLOWED_TONES.has(toneRaw) ? toneRaw : "stone";

      if (!slug || label.length < 2) {
        return NextResponse.json(
          { error: "Nama tag minimal 2 karakter." },
          { status: 400 },
        );
      }

      const { data: tagRow, error: tagErr } = await adminClient
        .from("tag_catalog")
        .upsert({ slug, label: label.toLowerCase(), tone }, { onConflict: "slug" })
        .select("slug, label, tone")
        .single();

      if (tagErr || !tagRow) {
        return NextResponse.json(
          { error: "Gagal menyimpan tag baru." },
          { status: 500 },
        );
      }

      return NextResponse.json({ ok: true, tag: tagRow }, { status: 201 });
    }

    // kind === "member": buat akun Auth + profil oleh admin
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const year = 2026;
    const facultyRaw = String(body.faculty ?? "STEI-K");
    const faculty = (FACULTY_CODES as readonly string[]).includes(facultyRaw)
      ? facultyRaw
      : "STEI-K";

    if (!email || password.length < 6 || !name || !Number.isInteger(year)) {
      return NextResponse.json(
        { error: "Email, kata sandi min. 6 karakter, dan nama wajib diisi." },
        { status: 400 },
      );
    }

    const { data: created, error: createErr } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name },
      });

    if (createErr || !created.user) {
      return NextResponse.json(
        { error: createErr?.message ?? "Gagal membuat akun pengguna." },
        { status: 400 },
      );
    }

    const memberId = `member-${year}-${randomUUID().slice(0, 8)}`;
    const accessTags = parseAccessTagsJson(body.accessTags);
    const cosmeticTags = Array.isArray(body.cosmeticTags)
      ? body.cosmeticTags.filter((x): x is string => typeof x === "string")
      : [];

    const { data: inserted, error: insertErr } = await adminClient
      .from("profiles")
      .insert({
        id: created.user.id,
        email,
        role: body.accountRole === "admin" ? "admin" : "anggota",
        member_id: memberId,
        name,
        year,
        academic_status: "Mahasiswa",
        role_type: body.roleType === "pj" ? "pj" : "anggota",
        faculty,
        major: typeof body.major === "string" ? body.major.trim() : "",
        quote: typeof body.quote === "string" ? body.quote.trim() : "",
        bio: typeof body.bio === "string" ? body.bio.trim() : "",
        bg_color: typeof body.bgColor === "string" ? body.bgColor : "#524352",
        instagram: typeof body.instagram === "string" ? body.instagram.trim() || null : null,
        line_id: typeof body.lineId === "string" ? body.lineId.trim() || null : null,
        cosmetic_tags: cosmeticTags,
        access_tags: accessTags,
      })
      .select("*")
      .single();

    if (insertErr || !inserted) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      return NextResponse.json(
        { error: "Gagal menyimpan profil anggota baru." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { ok: true, member: rowToMemberItem(inserted as ProfileRow) },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Permintaan admin tidak valid." },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }

  const sessionUser = await getCurrentSessionUser();
  if (!isAdmin(sessionUser)) {
    return NextResponse.json(
      { error: "Hanya admin yang dapat mengubah data anggota." },
      { status: 403 },
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const memberId = typeof body.memberId === "string" ? body.memberId.trim() : "";
    if (!memberId) {
      return NextResponse.json({ error: "memberId wajib diisi." }, { status: 400 });
    }

    const dbPatch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.name === "string" && body.name.trim()) dbPatch.name = body.name.trim();
    if (body.roleType === "pj" || body.roleType === "anggota") {
      dbPatch.role_type = body.roleType;
    }
    if (body.accountRole === "admin" || body.accountRole === "anggota") {
      dbPatch.role = body.accountRole;
    }
    if (typeof body.faculty === "string" && (FACULTY_CODES as readonly string[]).includes(body.faculty)) {
      dbPatch.faculty = body.faculty;
    }
    if (typeof body.major === "string") dbPatch.major = body.major.trim();
    if (typeof body.quote === "string") dbPatch.quote = body.quote.trim();
    if (typeof body.bio === "string") dbPatch.bio = body.bio.trim();
    if (typeof body.bgColor === "string") dbPatch.bg_color = body.bgColor.trim();
    if (body.instagram === null || typeof body.instagram === "string") {
      dbPatch.instagram =
        typeof body.instagram === "string" ? body.instagram.trim() || null : null;
    }
    if (body.lineId === null || typeof body.lineId === "string") {
      dbPatch.line_id =
        typeof body.lineId === "string" ? body.lineId.trim() || null : null;
    }
    if (Array.isArray(body.cosmeticTags)) {
      dbPatch.cosmetic_tags = body.cosmeticTags.filter((x): x is string => typeof x === "string");
    }
    if (body.accessTags !== undefined) {
      dbPatch.access_tags = parseAccessTagsJson(body.accessTags);
    }

    const adminClient = getSupabaseAdminClient();
    const { data: updated, error } = await adminClient
      .from("profiles")
      .update(dbPatch)
      .eq("member_id", memberId)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: "Gagal memperbarui profil anggota." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      member: rowToMemberItem(updated as ProfileRow),
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan pembaruan admin tidak valid." },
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
  if (!isAdmin(sessionUser)) {
    return NextResponse.json(
      { error: "Hanya admin yang dapat menghapus anggota." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const memberId = url.searchParams.get("memberId")?.trim() ?? "";
  if (!memberId) {
    return NextResponse.json({ error: "memberId wajib diisi." }, { status: 400 });
  }

  const adminClient = getSupabaseAdminClient();
  const { data: target } = await adminClient
    .from("profiles")
    .select("id")
    .eq("member_id", memberId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Profil tidak ditemukan." }, { status: 404 });
  }

  if (target.id === sessionUser?.id) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus akun Anda sendiri yang sedang aktif." },
      { status: 400 },
    );
  }

  const { error } = await adminClient.auth.admin.deleteUser(target.id);
  if (error) {
    return NextResponse.json(
      { error: "Gagal menghapus akun anggota." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
