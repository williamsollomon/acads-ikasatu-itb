import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getCurrentSessionUser } from "@/lib/authServer";
import {
  downloadGoogleDriveFile,
  GDRIVE_PATH_PREFIX,
  isGoogleDriveConfigured,
} from "@/lib/googleDriveStorage";
import {
  DUMP_ADMIN_COOKIE,
  getSupabaseAdminClient,
  isSupabaseConfigured,
  verifyAdminAccessToken,
} from "@/lib/supabaseServer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SAFE_FILE_ID_RE = /^[a-zA-Z0-9_-]{10,80}$/;

/**
 * Endpoint proxy media Google Drive.
 * Memastikan foto /dump berstatus 'menunggu' (belum disetujui admin) TIDAK PERNAH
 * dapat diakses publik melalui ID file Google Drive secara langsung.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ fileId: string }> },
) {
  const { fileId } = await context.params;
  if (!SAFE_FILE_ID_RE.test(fileId)) {
    return NextResponse.json({ error: "ID berkas tidak valid." }, { status: 400 });
  }

  if (!isGoogleDriveConfigured()) {
    return NextResponse.json(
      { error: "Integrasi Google Drive Storage belum diaktifkan di server." },
      { status: 503 },
    );
  }

  let isPendingPrivateAsset = false;

  if (isSupabaseConfigured()) {
    const gdrivePath = `${GDRIVE_PATH_PREFIX}${fileId}`;
    const adminClient = getSupabaseAdminClient();
    const { data: dumpRow } = await adminClient
      .from("dump_photos")
      .select("status")
      .or(`storage_path.eq.${gdrivePath},thumb_path.eq.${gdrivePath}`)
      .maybeSingle();

    if (dumpRow && dumpRow.status !== "disetujui") {
      isPendingPrivateAsset = true;
      const [sessionUser, cookieStore] = await Promise.all([
        getCurrentSessionUser(),
        cookies(),
      ]);
      const dumpAdminCookie = cookieStore.get(DUMP_ADMIN_COOKIE)?.value;
      const legacyAdmin = await verifyAdminAccessToken(dumpAdminCookie);

      if (!isAdmin(sessionUser) && !legacyAdmin.ok) {
        return NextResponse.json(
          { error: "Foto belum disetujui admin dan bersifat privat." },
          { status: 403 },
        );
      }
    }
  }

  try {
    const file = await downloadGoogleDriveFile(fileId);
    return new NextResponse(file.buffer, {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": isPendingPrivateAsset
          ? "private, no-store"
          : "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Media tidak ditemukan di Google Drive." },
      { status: 404 },
    );
  }
}
