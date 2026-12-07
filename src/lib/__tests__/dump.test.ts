import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  checkRateLimitWindow,
  computeRowLayout,
  computeScatteredLayout,
  DUMP_MAX_CAPTION_LENGTH,
  DUMP_MAX_FILE_BYTES,
  formatDumpDate,
  getVisiblePhotoIds,
  validateUploadMetadata,
  type DumpPhotoItem,
} from "@/lib/dump";
import { sanitizeAndCreateThumb } from "@/lib/dumpImage";
import { sanitizeFullQualityWebp } from "@/lib/mediaSanitize";

const MOCK_PHOTOS: DumpPhotoItem[] = [
  {
    id: "photo-alpha",
    imageUrl: "/a.webp",
    thumbUrl: "/a-t.webp",
    caption: "Satu",
    width: 1200,
    height: 800,
    createdAt: "2026-12-05T10:00:00.000Z",
  },
  {
    id: "photo-beta",
    imageUrl: "/b.webp",
    thumbUrl: "/b-t.webp",
    caption: null,
    width: 600,
    height: 900,
    createdAt: "2026-01-14T08:00:00.000Z",
  },
  {
    id: "photo-gamma",
    imageUrl: "/c.webp",
    thumbUrl: "/c-t.webp",
    caption: "Tiga",
    width: 800,
    height: 800,
    createdAt: "2026-08-17T12:00:00.000Z",
  },
];

describe("formatDumpDate", () => {
  it('memformat tanggal unggah sesuai pola "5 Desember 2026"', () => {
    expect(formatDumpDate("2026-12-05T10:00:00.000Z")).toBe("5 Desember 2026");
    expect(formatDumpDate("2026-01-14T08:00:00.000Z")).toBe("14 Januari 2026");
    expect(formatDumpDate("2026-08-17T12:00:00.000Z")).toBe("17 Agustus 2026");
  });
});

describe("tata letak kanvas & viewport culling", () => {
  it("menghasilkan posisi dan rotasi acak yang deterministik setiap kali dipanggil", () => {
    const first = computeScatteredLayout(MOCK_PHOTOS);
    const second = computeScatteredLayout(MOCK_PHOTOS);
    expect(first).toEqual(second);
    expect(Object.keys(first)).toHaveLength(3);
  });

  it("menjaga rasio asli foto 1:1 pada frame potret, persegi, dan lanskap di mode kanvas bebas maupun baris", () => {
    const ratioSamples: DumpPhotoItem[] = [
      {
        id: "portrait-tall",
        imageUrl: "/p.webp",
        thumbUrl: "/p-t.webp",
        caption: null,
        width: 900,
        height: 1600,
        createdAt: "2026-12-05T10:00:00.000Z",
      },
      {
        id: "square",
        imageUrl: "/s.webp",
        thumbUrl: "/s-t.webp",
        caption: null,
        width: 800,
        height: 800,
        createdAt: "2026-12-05T10:00:00.000Z",
      },
      {
        id: "landscape-wide",
        imageUrl: "/l.webp",
        thumbUrl: "/l-t.webp",
        caption: null,
        width: 1920,
        height: 900,
        createdAt: "2026-12-05T10:00:00.000Z",
      },
    ];

    const scattered = computeScatteredLayout(ratioSamples);
    const row = computeRowLayout(ratioSamples);

    for (const sample of ratioSamples) {
      const targetRatio = sample.width / sample.height;
      const sc = scattered[sample.id];
      const rw = row[sample.id];

      expect(Math.abs(sc.imageWidth / sc.imageHeight - targetRatio)).toBeLessThan(0.04);
      expect(sc.height).toBe(sc.imageHeight + 34);
      expect(sc.width).toBe(sc.imageWidth + 12);

      expect(Math.abs(rw.imageWidth / rw.imageHeight - targetRatio)).toBeLessThan(0.04);
      expect(rw.height).toBe(204);
    }
  });

  it("menyusun baris horizontal rapi dengan rotasi 0 dan y=0", () => {
    const row = computeRowLayout(MOCK_PHOTOS);
    for (const photo of MOCK_PHOTOS) {
      expect(row[photo.id].y).toBe(0);
      expect(row[photo.id].rotation).toBe(0);
    }
    expect(row["photo-alpha"].x).toBeLessThan(row["photo-beta"].x);
    expect(row["photo-beta"].x).toBeLessThan(row["photo-gamma"].x);
  });

  it("hanya mengembalikan foto yang berada dalam area viewport (culling)", () => {
    const layouts = {
      "photo-alpha": { id: "photo-alpha", x: 0, y: 0, width: 200, height: 150, imageWidth: 188, imageHeight: 116, rotation: 0 },
      "photo-beta": { id: "photo-beta", x: 2400, y: 2400, width: 180, height: 220, imageWidth: 168, imageHeight: 186, rotation: 0 },
      "photo-gamma": { id: "photo-gamma", x: -120, y: 40, width: 200, height: 200, imageWidth: 188, imageHeight: 166, rotation: 0 },
    };
    const visible = getVisiblePhotoIds(
      MOCK_PHOTOS,
      layouts,
      { minX: -400, maxX: 400, minY: -300, maxY: 300 },
      100,
    );
    expect(visible).toContain("photo-alpha");
    expect(visible).toContain("photo-gamma");
    expect(visible).not.toContain("photo-beta");
  });
});

describe("validasi unggah & rate limit", () => {
  it("menolak jika izin tidak dicentang, format tidak valid, ukuran > 10MB, atau caption > 120 karakter", () => {
    expect(
      validateUploadMetadata({
        mimeType: "image/jpeg",
        sizeBytes: 500_000,
        caption: "Halo",
        consent: false,
      }).valid,
    ).toBe(false);

    expect(
      validateUploadMetadata({
        mimeType: "image/gif",
        sizeBytes: 500_000,
        caption: "",
        consent: true,
      }).valid,
    ).toBe(false);

    expect(
      validateUploadMetadata({
        mimeType: "image/png",
        sizeBytes: DUMP_MAX_FILE_BYTES + 1,
        caption: "",
        consent: true,
      }).valid,
    ).toBe(false);

    expect(
      validateUploadMetadata({
        mimeType: "image/webp",
        sizeBytes: 100_000,
        caption: "a".repeat(DUMP_MAX_CAPTION_LENGTH + 1),
        consent: true,
      }).valid,
    ).toBe(false);

    const ok = validateUploadMetadata({
      mimeType: "image/jpeg",
      sizeBytes: 2_000_000,
      caption: "  Kenangan TPB  ",
      consent: true,
    });
    expect(ok.valid).toBe(true);
    expect(ok.cleanCaption).toBe("Kenangan TPB");
  });

  it("membatasi jumlah unggahan per pengunjung dalam jendela 1 jam", () => {
    const now = new Date("2026-12-06T12:00:00.000Z").getTime();
    const fiveRecent = [
      "2026-12-06T11:10:00.000Z",
      "2026-12-06T11:20:00.000Z",
      "2026-12-06T11:30:00.000Z",
      "2026-12-06T11:40:00.000Z",
      "2026-12-06T11:50:00.000Z",
    ];
    const blocked = checkRateLimitWindow(fiveRecent, now, 5);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const oldTimestamps = ["2026-12-06T09:00:00.000Z", "2026-12-06T11:55:00.000Z"];
    const allowed = checkRateLimitWindow(oldTimestamps, now, 5);
    expect(allowed.allowed).toBe(true);
    expect(allowed.remaining).toBe(4);
  });
});

describe("sanitizeAndCreateThumb (penghapusan EXIF & GPS)", () => {
  it("menghapus seluruh metadata EXIF termasuk tag GPS dan menghasilkan thumbnail WebP", async () => {
    // Buat JPEG uji yang sengaja menyematkan metadata EXIF + GPS
    const jpegWithExif = await sharp({
      create: {
        width: 800,
        height: 600,
        channels: 3,
        background: { r: 23, g: 22, b: 20 },
      },
    })
      .jpeg({ quality: 90 })
      .withExif({
        IFD0: {
          Make: "TestCamera",
          ImageDescription: "Rahasia Lokasi",
        },
        IFD3: {
          GPSLatitudeRef: "S",
          GPSLatitude: "6 53 29",
          GPSLongitudeRef: "E",
          GPSLongitude: "107 36 38",
        },
      })
      .toBuffer();

    const beforeMeta = await sharp(jpegWithExif).metadata();
    expect(beforeMeta.exif).toBeDefined();

    const result = await sanitizeAndCreateThumb(jpegWithExif);
    expect(result.contentType).toBe("image/webp");
    expect(result.width).toBe(800);
    expect(result.height).toBe(600);

    const afterFullMeta = await sharp(result.fullBuffer).metadata();
    const afterThumbMeta = await sharp(result.thumbBuffer).metadata();

    expect(afterFullMeta.format).toBe("webp");
    expect(afterFullMeta.exif).toBeUndefined();
    expect(afterFullMeta.xmp).toBeUndefined();
    expect(afterFullMeta.iptc).toBeUndefined();
    expect(afterThumbMeta.format).toBe("webp");
    expect(afterThumbMeta.exif).toBeUndefined();
    expect(afterThumbMeta.width).toBeLessThanOrEqual(1200);
  });

  it("mempertahankan resolusi penuh pada gambar beresolusi tinggi (tidak mengecilkan ke 1600px)", async () => {
    const hiResJpeg = await sharp({
      create: {
        width: 2400,
        height: 1600,
        channels: 3,
        background: { r: 44, g: 82, b: 130 },
      },
    })
      .jpeg({ quality: 92 })
      .toBuffer();

    const result = await sanitizeAndCreateThumb(hiResJpeg);
    expect(result.width).toBe(2400);
    expect(result.height).toBe(1600);

    const afterThumbMeta = await sharp(result.thumbBuffer).metadata();
    expect(afterThumbMeta.format).toBe("webp");
    expect(afterThumbMeta.width).toBe(1200);
    expect(afterThumbMeta.height).toBe(800);
  });

  it("mempertahankan dimensi penuh PNG dan menghapus metadata lewat sanitizeFullQualityWebp", async () => {
    const pngWithText = await sharp({
      create: {
        width: 1000,
        height: 800,
        channels: 4,
        background: { r: 240, g: 240, b: 235, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const result = await sanitizeFullQualityWebp(pngWithText);
    expect(result.contentType).toBe("image/webp");
    expect(result.width).toBe(1000);
    expect(result.height).toBe(800);

    const outMeta = await sharp(result.buffer).metadata();
    expect(outMeta.format).toBe("webp");
    expect(outMeta.exif).toBeUndefined();
    expect(outMeta.xmp).toBeUndefined();
    expect(outMeta.iptc).toBeUndefined();
  });
});
