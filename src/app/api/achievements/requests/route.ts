import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getCurrentSessionUser } from "@/lib/authServer";
import type { AchievementProposedPatch } from "@/lib/contentStore";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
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
    const body = (await request.json()) as {
      achievementId?: unknown;
      actionType?: unknown;
      reason?: unknown;
      proposedPatch?: AchievementProposedPatch;
    };

    const achievementId =
      typeof body.achievementId === "string" ? body.achievementId.trim() : "";
    const actionType = body.actionType === "delete" ? "delete" : "edit";
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";

    if (!achievementId || reason.length < 3 || reason.length > 300) {
      return NextResponse.json(
        { error: "ID prestasi dan alasan pengajuan (min. 3 karakter) wajib diisi." },
        { status: 400 },
      );
    }

    const adminClient = getSupabaseAdminClient();
    const { data: inserted, error } = await adminClient
      .from("achievement_change_requests")
      .insert({
        achievement_id: achievementId,
        requested_by: sessionUser.id,
        action_type: actionType,
        reason,
        proposed_payload: actionType === "edit" ? body.proposedPatch ?? null : null,
        status: "menunggu",
      })
      .select("*")
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { error: "Gagal mengirim permintaan ke admin." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, id: inserted.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Permintaan pengajuan tidak valid." },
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
      { error: "Hanya admin yang dapat menyetujui atau menolak pengajuan." },
      { status: 403 },
    );
  }

  try {
    const body = (await request.json()) as {
      requestId?: unknown;
      decision?: unknown;
    };
    const requestId = typeof body.requestId === "string" ? body.requestId.trim() : "";
    const decision = body.decision === "reject" ? "reject" : "approve";

    if (!requestId) {
      return NextResponse.json(
        { error: "requestId wajib diisi." },
        { status: 400 },
      );
    }

    const adminClient = getSupabaseAdminClient();
    const { data: reqRow, error: fetchErr } = await adminClient
      .from("achievement_change_requests")
      .select("*")
      .eq("id", requestId)
      .single();

    if (fetchErr || !reqRow) {
      return NextResponse.json(
        { error: "Pengajuan tidak ditemukan." },
        { status: 404 },
      );
    }

    if (decision === "approve") {
      if (reqRow.action_type === "delete") {
        await adminClient
          .from("achievements")
          .delete()
          .eq("id", reqRow.achievement_id);
      } else if (reqRow.proposed_payload && typeof reqRow.proposed_payload === "object") {
        const patch = reqRow.proposed_payload as AchievementProposedPatch;
        const dbPatch: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };
        if (patch.year !== undefined) dbPatch.year = patch.year;
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.recipients !== undefined) dbPatch.recipients = patch.recipients;
        if (patch.description !== undefined) dbPatch.description = patch.description;
        if (patch.detailUrl !== undefined) dbPatch.detail_url = patch.detailUrl;

        await adminClient
          .from("achievements")
          .update(dbPatch)
          .eq("id", reqRow.achievement_id);
      }
    }

    const nextStatus = decision === "approve" ? "disetujui" : "ditolak";
    await adminClient
      .from("achievement_change_requests")
      .update({
        status: nextStatus,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", requestId);

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch {
    return NextResponse.json(
      { error: "Permintaan persetujuan tidak valid." },
      { status: 400 },
    );
  }
}
