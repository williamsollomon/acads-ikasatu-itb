/**
 * =============================================================================
 * KONFIGURASI PENYIMPANAN GOOGLE DRIVE ("Storage Acads IKASATU")
 * =============================================================================
 *
 * File ini menghubungkan fitur unggah media website (/dump, foto profil & latar
 * anggota, serta foto prestasi /achievements) ke folder Google Drive resmi:
 *   "Storage Acads IKASATU" (akun Google Drive: rezon123xb@gmail.com)
 *
 * Cara kerja dua mode:
 * - Jika kredensial OAuth server (`GOOGLE_DRIVE_CLIENT_ID`,
 *   `GOOGLE_DRIVE_CLIENT_SECRET`, `GOOGLE_DRIVE_REFRESH_TOKEN`) terisi di
 *   `.env.local` / Vercel, semua media otomatis disimpan ke subfolder Drive di
 *   bawah dan disajikan lewat endpoint proxy aman `/api/media/gdrive/[fileId]`.
 * - Jika kredensial Drive belum diisi, sistem otomatis fallback ke Supabase
 *   Storage (atau simulasi lokal bila Supabase juga belum dihubungkan).
 * =============================================================================
 */

export const GDRIVE_PATH_PREFIX = "gdrive:";

const DEFAULT_GDRIVE_FOLDERS = {
  root: "1qXkbkQnoX-mjBWanCNckjwEZDt2l8VQL",
  dumpApproved: "1pZ3HxOQ9kW8bB42b0g7US__QRG2eD3gY",
  dumpPending: "1pRkIfbKh27rL6FdWJO0snZhLvB2zxvIF",
  memberPortraits: "14NykzTEsadPMHIUN5r1StjBczsBH1cZq",
  memberBackgrounds: "1sov9SsvgavkxjLdjb0Rgdwi-N7CfWA2s",
  achievements: "1GAXfXfaRmGk90MmEwpFcCfuIGD86khW8",
  websiteAssets: "10PscMaVxggjSfVRsDPSEQzL_G5xCNbJ9",
} as const;

export const GDRIVE_STORAGE_FOLDERS = {
  root:
    process.env.GOOGLE_DRIVE_FOLDER_ROOT?.trim() || DEFAULT_GDRIVE_FOLDERS.root,
  dumpApproved:
    process.env.GOOGLE_DRIVE_FOLDER_DUMP_APPROVED?.trim() ||
    DEFAULT_GDRIVE_FOLDERS.dumpApproved,
  dumpPending:
    process.env.GOOGLE_DRIVE_FOLDER_DUMP_PENDING?.trim() ||
    DEFAULT_GDRIVE_FOLDERS.dumpPending,
  memberPortraits:
    process.env.GOOGLE_DRIVE_FOLDER_MEMBER_PORTRAITS?.trim() ||
    DEFAULT_GDRIVE_FOLDERS.memberPortraits,
  memberBackgrounds:
    process.env.GOOGLE_DRIVE_FOLDER_MEMBER_BACKGROUNDS?.trim() ||
    DEFAULT_GDRIVE_FOLDERS.memberBackgrounds,
  achievements:
    process.env.GOOGLE_DRIVE_FOLDER_ACHIEVEMENTS?.trim() ||
    DEFAULT_GDRIVE_FOLDERS.achievements,
  websiteAssets:
    process.env.GOOGLE_DRIVE_FOLDER_WEBSITE_ASSETS?.trim() ||
    DEFAULT_GDRIVE_FOLDERS.websiteAssets,
} as const;

interface TokenCache {
  accessToken: string;
  expiresAtMs: number;
}

let cachedToken: TokenCache | null = null;

/**
 * Mengecek apakah kredensial OAuth Google Drive di sisi server sudah diisi lengkap.
 */
export function isGoogleDriveConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_DRIVE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim() &&
      process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim(),
  );
}

/**
 * Mengecek apakah path di database berasal dari Google Drive ("gdrive:<fileId>").
 */
export function isGoogleDriveStoragePath(
  storagePath: string | null | undefined,
): boolean {
  return Boolean(storagePath && storagePath.startsWith(GDRIVE_PATH_PREFIX));
}

/**
 * Mengambil File ID Google Drive dari nilai path berawalan "gdrive:".
 */
export function extractGoogleDriveFileId(
  storagePath: string | null | undefined,
): string | null {
  if (!isGoogleDriveStoragePath(storagePath)) return null;
  const rawId = storagePath!.slice(GDRIVE_PATH_PREFIX.length).trim();
  return /^[a-zA-Z0-9_-]{10,80}$/.test(rawId) ? rawId : null;
}

/**
 * Membangun URL proxy server internal untuk menampilkan gambar dari Google Drive secara aman.
 */
export function buildGoogleDriveProxyUrl(fileId: string): string {
  return `/api/media/gdrive/${encodeURIComponent(fileId)}`;
}

async function getGoogleDriveAccessToken(): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAtMs - 60_000 > now) {
    return cachedToken.accessToken;
  }

  const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim();

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Kredensial Google Drive (GOOGLE_DRIVE_CLIENT_ID / SECRET / REFRESH_TOKEN) belum diatur di server.",
    );
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Gagal memperbarui token akses Google Drive.");
  }

  const json = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!json.access_token) {
    throw new Error("Respons token Google Drive tidak valid.");
  }

  cachedToken = {
    accessToken: json.access_token,
    expiresAtMs: now + (json.expires_in ?? 3500) * 1000,
  };

  return cachedToken.accessToken;
}

/**
 * Mengunggah file biner (WebP/PNG/JPEG bersih) ke subfolder Google Drive tertentu.
 */
export async function uploadBufferToGoogleDrive(input: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  folderId: string;
}): Promise<{ fileId: string; proxyUrl: string; storagePath: string }> {
  const accessToken = await getGoogleDriveAccessToken();
  const boundary = `acads_ikasatu_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  const metadataPart = JSON.stringify({
    name: input.fileName,
    parents: [input.folderId],
  });

  const head = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataPart}\r\n--${boundary}\r\nContent-Type: ${input.mimeType}\r\n\r\n`,
    "utf8",
  );
  const tail = Buffer.from(`\r\n--${boundary}--`, "utf8");
  const multipartBody = Buffer.concat([head, input.buffer, tail]);

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
        "Content-Length": String(multipartBody.byteLength),
      },
      body: new Uint8Array(multipartBody),
      cache: "no-store",
    },
  );

  if (!res.ok) {
    throw new Error("Gagal mengunggah file media ke folder Google Drive.");
  }

  const json = (await res.json()) as { id?: string };
  if (!json.id) {
    throw new Error("ID file Google Drive tidak diterima setelah unggah.");
  }

  return {
    fileId: json.id,
    proxyUrl: buildGoogleDriveProxyUrl(json.id),
    storagePath: `${GDRIVE_PATH_PREFIX}${json.id}`,
  };
}

/**
 * Memindahkan file dari folder antrean moderasi ke folder disetujui pada Google Drive.
 */
export async function moveGoogleDriveFile(
  fileId: string,
  fromFolderId: string,
  toFolderId: string,
): Promise<void> {
  const accessToken = await getGoogleDriveAccessToken();
  const params = new URLSearchParams({
    addParents: toFolderId,
    removeParents: fromFolderId,
    fields: "id,parents",
  });

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?${params.toString()}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    },
  );

  if (!res.ok) {
    throw new Error("Gagal memindahkan file antar folder Google Drive.");
  }
}

/**
 * Menghapus file dari Google Drive saat konten ditolak atau dihapus admin/pemilik.
 */
export async function deleteGoogleDriveFile(fileId: string): Promise<void> {
  const accessToken = await getGoogleDriveAccessToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    },
  );

  if (!res.ok && res.status !== 404) {
    throw new Error("Gagal menghapus file media dari Google Drive.");
  }
}

/**
 * Mengunduh stream/buffer biner sebuah file dari Google Drive untuk diteruskan ke browser.
 */
export async function downloadGoogleDriveFile(fileId: string): Promise<{
  buffer: ArrayBuffer;
  contentType: string;
}> {
  const accessToken = await getGoogleDriveAccessToken();
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    },
  );

  if (!res.ok) {
    throw new Error(`File media Google Drive tidak tersedia (${res.status}).`);
  }

  return {
    buffer: await res.arrayBuffer(),
    contentType: res.headers.get("content-type") || "image/webp",
  };
}
