import { NextResponse } from "next/server";
import type { AchievementItem } from "@/data/achievements";
import { canAddAchievement, isAdmin } from "@/lib/auth";
import { getCurrentSessionUser } from "@/lib/authServer";
import {
  validateAchievementInput,
  type AchievementChangeRequest,
  type AchievementProposedPatch,
} from "@/lib/contentStore";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

interface AchievementRow {
  id: string;
  year: number;
  title: string;
  recipients: string[] | null;
  description: string;
  image_url: string | null;
  image_alt: string | null;
  detail_url: string | null;
}

interface RequestRow {
  id: string;
  achievement_id: string;
  requested_by: string | null;
  action_type: "edit" | "delete";
  proposed_payload: AchievementProposedPatch | null;
  reason: string;
  status: "menunggu" | "disetujui" | "ditolak";
  created_at: string;
}

function mapAchievementRow(row: AchievementRow): AchievementItem {
  return {
    id: row.id,
    year: row.year,
    title: row.title,
    recipients: Array.isArray(row.recipients) ? row.recipients : [],
    description: row.description,
    imageUrl: row.image_url,
    imageAlt: row.image_alt ?? undefined,
    detailUrl: row.detail_url,
  };
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      items: [],
      requests: [],
    });
  }

  try {
    const [sessionUser, adminClient] = await Promise.all([
      getCurrentSessionUser(),
      Promise.resolve(getSupabaseAdminClient()),
    ]);

    const { data: achData, error } = await adminClient
      .from("achievements")
      .select(
        "id, year, title, recipients, description, image_url, image_alt, detail_url",
      )
      .order("year", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: "Gagal memuat daftar prestasi." },
        { status: 500 },
      );
    }

    const items = ((achData ?? []) as AchievementRow[]).map(mapAchievementRow);
    const titleById = new Map(items.map((item) => [item.id, item.title]));

    let requests: AchievementChangeRequest[] = [];
    if (sessionUser) {
      let reqQuery = adminClient
        .from("achievement_change_requests")
        .select(
          "id, achievement_id, requested_by, action_type, proposed_payload, reason, status, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(100);

      if (!isAdmin(sessionUser)) {
        reqQuery = reqQuery.eq("requested_by", sessionUser.id);
      }

      const { data: reqData } = await reqQuery;
      const rows = (reqData ?? []) as RequestRow[];

      const userIds = Array.from(
        new Set(rows.map((r) => r.requested_by).filter((x): x is string => Boolean(x))),
      );
      const namesMap = new Map<string, string>();
      if (userIds.length > 0) {
        const { data: profiles } = await adminClient
          .from("profiles")
          .select("id, name")
          .in("id", userIds);
        for (const prof of profiles ?? []) {
          namesMap.set(String(prof.id), String(prof.name));
        }
      }

      requests = rows.map((row) => ({
        id: row.id,
        achievementId: row.achievement_id,
        achievementTitle: titleById.get(row.achievement_id) ?? "Prestasi",
        requestedByUserId: row.requested_by ?? "",
        requestedByName:
          (row.requested_by ? namesMap.get(row.requested_by) : null) ?? "Anggota",
        actionType: row.action_type,
        reason: row.reason,
        proposedPatch: row.proposed_payload ?? undefined,
        status: row.status,
        createdAt: row.created_at,
      }));
    }

    return NextResponse.json({
      configured: true,
      items,
      requests,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghubungi server prestasi." },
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
  if (!canAddAchievement(sessionUser) || !sessionUser) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk menambahkan prestasi." },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const validation = validateAchievementInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const adminClient = getSupabaseAdminClient();
    const { data: inserted, error } = await adminClient
      .from("achievements")
      .insert({
        year: validation.data.year,
        title: validation.data.title,
        recipients: validation.data.recipients,
        description: validation.data.description,
        image_url: validation.data.imageUrl,
        image_alt: validation.data.imageAlt ?? null,
        detail_url: validation.data.detailUrl,
        created_by: sessionUser.id,
      })
      .select("*")
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { error: "Gagal menyimpan prestasi baru." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { ok: true, item: mapAchievementRow(inserted as AchievementRow) },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Permintaan tambah prestasi tidak valid." },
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
      { error: "Hanya admin yang dapat mengedit prestasi secara langsung. Gunakan Ajukan Perubahan." },
      { status: 403 },
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "ID prestasi wajib diisi." }, { status: 400 });
    }

    const validation = validateAchievementInput(body);
    if (!validation.valid || !validation.data) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const adminClient = getSupabaseAdminClient();
    const { data: updated, error } = await adminClient
      .from("achievements")
      .update({
        year: validation.data.year,
        title: validation.data.title,
        recipients: validation.data.recipients,
        description: validation.data.description,
        image_url: validation.data.imageUrl,
        image_alt: validation.data.imageAlt ?? null,
        detail_url: validation.data.detailUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: "Gagal memperbarui prestasi." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      item: mapAchievementRow(updated as AchievementRow),
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan edit prestasi tidak valid." },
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
      { error: "Hanya admin yang dapat menghapus prestasi secara langsung." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim() ?? "";
  if (!id) {
    return NextResponse.json({ error: "ID prestasi wajib diisi." }, { status: 400 });
  }

  const adminClient = getSupabaseAdminClient();
  const { error } = await adminClient.from("achievements").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: "Gagal menghapus prestasi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
