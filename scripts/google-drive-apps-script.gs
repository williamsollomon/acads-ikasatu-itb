/**
 * Google Apps Script Bridge — Penyimpanan Media "Storage Acads IKASATU"
 *
 * Cara pasang:
 * 1. Buka https://script.google.com memakai akun Google pemilik folder (rezon123xb@gmail.com).
 * 2. Buat New project, tempel seluruh kode ini, lalu ganti nilai SCRIPT_SECRET sesuai
 *    environment variable GOOGLE_DRIVE_SCRIPT_SECRET di Vercel / .env.local.
 * 3. Klik Deploy -> New deployment -> pilih tipe Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Klik Deploy, lakukan Authorize access sekali, lalu salin Web app URL ke
 *    environment variable GOOGLE_DRIVE_SCRIPT_URL.
 */

var SCRIPT_SECRET = "GANTI_DENGAN_GOOGLE_DRIVE_SCRIPT_SECRET";

var ALLOWED_FOLDERS = {
  "1qXkbkQnoX-mjBWanCNckjwEZDt2l8VQL": true, // Storage Acads IKASATU (Root)
  "1pZ3HxOQ9kW8bB42b0g7US__QRG2eD3gY": true, // Foto Dump (Disetujui)
  "1pRkIfbKh27rL6FdWJO0snZhLvB2zxvIF": true, // Foto Dump (Antrean Moderasi)
  "14NykzTEsadPMHIUN5r1StjBczsBH1cZq": true, // Foto Profil Anggota
  "1sov9SsvgavkxjLdjb0Rgdwi-N7CfWA2s": true, // Background Profil Anggota
  "1GAXfXfaRmGk90MmEwpFcCfuIGD86khW8": true, // Foto Prestasi (Achievements)
  "10PscMaVxggjSfVRsDPSEQzL_G5xCNbJ9": true, // Aset Website
};

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function isFileInsideAllowedFolder(file) {
  var parents = file.getParents();
  while (parents.hasNext()) {
    var parent = parents.next();
    if (ALLOWED_FOLDERS[parent.getId()]) {
      return true;
    }
  }
  return false;
}

function doGet() {
  return jsonResponse({ ok: true, service: "Storage Acads IKASATU Drive Bridge" });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    var payload = JSON.parse(raw);

    if (!payload || payload.secret !== SCRIPT_SECRET) {
      return jsonResponse({ ok: false, error: "Secret tidak valid." });
    }

    var action = payload.action;

    if (action === "upload") {
      var folderId = payload.folderId;
      if (!ALLOWED_FOLDERS[folderId]) {
        return jsonResponse({ ok: false, error: "Folder tujuan tidak diizinkan." });
      }
      var folder = DriveApp.getFolderById(folderId);
      var bytes = Utilities.base64Decode(String(payload.dataBase64 || ""));
      var blob = Utilities.newBlob(
        bytes,
        String(payload.mimeType || "image/webp"),
        String(payload.fileName || "media.webp")
      );
      var created = folder.createFile(blob);
      return jsonResponse({ ok: true, id: created.getId() });
    }

    if (action === "download") {
      var file = DriveApp.getFileById(String(payload.fileId || ""));
      if (!isFileInsideAllowedFolder(file)) {
        return jsonResponse({ ok: false, error: "Akses file ditolak." });
      }
      var blob = file.getBlob();
      return jsonResponse({
        ok: true,
        contentType: blob.getContentType() || "image/webp",
        dataBase64: Utilities.base64Encode(blob.getBytes()),
      });
    }

    if (action === "move") {
      var toFolderId = String(payload.toFolderId || "");
      if (!ALLOWED_FOLDERS[toFolderId]) {
        return jsonResponse({ ok: false, error: "Folder tujuan pindah tidak diizinkan." });
      }
      var fileToMove = DriveApp.getFileById(String(payload.fileId || ""));
      if (!isFileInsideAllowedFolder(fileToMove)) {
        return jsonResponse({ ok: false, error: "Akses file ditolak." });
      }
      var targetFolder = DriveApp.getFolderById(toFolderId);
      fileToMove.moveTo(targetFolder);
      return jsonResponse({ ok: true });
    }

    if (action === "delete") {
      var targetId = String(payload.fileId || "");
      if (!targetId) {
        return jsonResponse({ ok: true });
      }
      try {
        var fileToDelete = DriveApp.getFileById(targetId);
        if (!isFileInsideAllowedFolder(fileToDelete)) {
          return jsonResponse({ ok: false, error: "Akses file ditolak." });
        }
        fileToDelete.setTrashed(true);
      } catch (notFoundErr) {
        // Abaikan bila file sudah terhapus di Drive
      }
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ ok: false, error: "Aksi tidak dikenali." });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
