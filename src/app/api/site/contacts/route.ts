import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getCurrentSessionUser } from "@/lib/authServer";
import {
  DEFAULT_CONTACT_PERSONS,
  validateContactPersons,
} from "@/lib/siteContacts";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

const SITE_CONTACTS_KEY = "contact_persons";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      contacts: DEFAULT_CONTACT_PERSONS,
    });
  }

  try {
    const adminClient = getSupabaseAdminClient();
    const { data, error } = await adminClient
      .from("site_settings")
      .select("value")
      .eq("key", SITE_CONTACTS_KEY)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({
        configured: true,
        contacts: DEFAULT_CONTACT_PERSONS,
      });
    }

    const validation = validateContactPersons(data.value);
    return NextResponse.json({
      configured: true,
      contacts:
        validation.valid && validation.contacts
          ? validation.contacts
          : DEFAULT_CONTACT_PERSONS,
    });
  } catch {
    return NextResponse.json({
      configured: true,
      contacts: DEFAULT_CONTACT_PERSONS,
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
      { error: "Hanya admin yang dapat mengubah daftar CP Hubungi Kami." },
      { status: 403 },
    );
  }

  try {
    const body = (await request.json()) as { contacts?: unknown };
    const validation = validateContactPersons(body.contacts);
    if (!validation.valid || !validation.contacts) {
      return NextResponse.json(
        { error: validation.error ?? "Data CP tidak valid." },
        { status: 400 },
      );
    }

    const adminClient = getSupabaseAdminClient();
    const { error } = await adminClient.from("site_settings").upsert(
      {
        key: SITE_CONTACTS_KEY,
        value: validation.contacts,
        updated_by: sessionUser?.id ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );

    if (error) {
      return NextResponse.json(
        { error: "Gagal menyimpan daftar CP ke database." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      contacts: validation.contacts,
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan pembaruan CP tidak valid." },
      { status: 400 },
    );
  }
}
