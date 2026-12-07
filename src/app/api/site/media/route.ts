import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getCurrentSessionUser } from "@/lib/authServer";
import { DEFAULT_SITE_MEDIA, validateSiteMedia } from "@/lib/siteMedia";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

const SITE_MEDIA_KEY = "site_media";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      media: DEFAULT_SITE_MEDIA,
    });
  }

  try {
    const adminClient = getSupabaseAdminClient();
    const { data, error } = await adminClient
      .from("site_settings")
      .select("value")
      .eq("key", SITE_MEDIA_KEY)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({
        configured: true,
        media: DEFAULT_SITE_MEDIA,
      });
    }

    const validation = validateSiteMedia(data.value);
    return NextResponse.json({
      configured: true,
      media:
        validation.valid && validation.media
          ? validation.media
          : DEFAULT_SITE_MEDIA,
    });
  } catch {
    return NextResponse.json({
      configured: true,
      media: DEFAULT_SITE_MEDIA,
    });
  }
}

export async function PUT(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi pada server." },
      { status: 503 },
    );
  }

  const sessionUser = await getCurrentSessionUser();
  if (!isAdmin(sessionUser)) {
    return NextResponse.json(
      { error: "Hanya admin yang dapat mengubah foto Hero dan Footer website." },
      { status: 403 },
    );
  }

  try {
    const body = (await request.json()) as { media?: unknown };
    const validation = validateSiteMedia(body.media);
    if (!validation.valid || !validation.media) {
      return NextResponse.json(
        { error: validation.error ?? "Data media website tidak valid." },
        { status: 400 },
      );
    }

    const adminClient = getSupabaseAdminClient();
    const { error } = await adminClient.from("site_settings").upsert(
      {
        key: SITE_MEDIA_KEY,
        value: validation.media,
        updated_by: sessionUser?.id ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );

    if (error) {
      return NextResponse.json(
        { error: "Gagal menyimpan pengaturan media website ke database." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      media: validation.media,
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan pembaruan media website tidak valid." },
      { status: 400 },
    );
  }
}
