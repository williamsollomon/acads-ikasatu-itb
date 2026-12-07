import { afterEach, describe, expect, it } from "vitest";
import {
  buildGoogleDriveProxyUrl,
  extractGoogleDriveFileId,
  GDRIVE_PATH_PREFIX,
  GDRIVE_STORAGE_FOLDERS,
  isGoogleDriveConfigured,
  isGoogleDriveStoragePath,
} from "@/lib/googleDriveStorage";

describe("googleDriveStorage helper & folder konfigurasi", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("menyimpan seluruh 7 ID folder Storage Acads IKASATU", () => {
    expect(GDRIVE_STORAGE_FOLDERS.root.length).toBeGreaterThan(10);
    expect(GDRIVE_STORAGE_FOLDERS.dumpApproved.length).toBeGreaterThan(10);
    expect(GDRIVE_STORAGE_FOLDERS.dumpPending.length).toBeGreaterThan(10);
    expect(GDRIVE_STORAGE_FOLDERS.memberPortraits.length).toBeGreaterThan(10);
    expect(GDRIVE_STORAGE_FOLDERS.memberBackgrounds.length).toBeGreaterThan(10);
    expect(GDRIVE_STORAGE_FOLDERS.achievements.length).toBeGreaterThan(10);
    expect(GDRIVE_STORAGE_FOLDERS.websiteAssets.length).toBeGreaterThan(10);
  });

  it("mengenali dan mengekstrak path berawalan gdrive: secara aman", () => {
    const sampleId = "1qXkbkQnoX-mjBWanCNckjwEZDt2l8VQL";
    const storagePath = `${GDRIVE_PATH_PREFIX}${sampleId}`;

    expect(isGoogleDriveStoragePath(storagePath)).toBe(true);
    expect(isGoogleDriveStoragePath("abc/full.webp")).toBe(false);
    expect(isGoogleDriveStoragePath(null)).toBe(false);

    expect(extractGoogleDriveFileId(storagePath)).toBe(sampleId);
    expect(extractGoogleDriveFileId("gdrive:pendek")).toBeNull();
    expect(extractGoogleDriveFileId("gdrive:../../evil")).toBeNull();

    expect(buildGoogleDriveProxyUrl(sampleId)).toBe(`/api/media/gdrive/${sampleId}`);
  });

  it("mengecek kelengkapan kredensial Apps Script Bridge maupun OAuth Google Drive dari environment variable", () => {
    delete process.env.GOOGLE_DRIVE_SCRIPT_URL;
    delete process.env.GOOGLE_DRIVE_SCRIPT_SECRET;
    delete process.env.GOOGLE_DRIVE_CLIENT_ID;
    delete process.env.GOOGLE_DRIVE_CLIENT_SECRET;
    delete process.env.GOOGLE_DRIVE_REFRESH_TOKEN;
    expect(isGoogleDriveConfigured()).toBe(false);

    process.env.GOOGLE_DRIVE_SCRIPT_URL = "https://script.google.com/macros/s/demo/exec";
    process.env.GOOGLE_DRIVE_SCRIPT_SECRET = "rahasia-demo";
    expect(isGoogleDriveConfigured()).toBe(true);

    delete process.env.GOOGLE_DRIVE_SCRIPT_URL;
    delete process.env.GOOGLE_DRIVE_SCRIPT_SECRET;
    process.env.GOOGLE_DRIVE_CLIENT_ID = "client-id";
    process.env.GOOGLE_DRIVE_CLIENT_SECRET = "client-secret";
    process.env.GOOGLE_DRIVE_REFRESH_TOKEN = "refresh-token";
    expect(isGoogleDriveConfigured()).toBe(true);
  });
});
