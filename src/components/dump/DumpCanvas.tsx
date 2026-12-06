"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import { loadDemoDumpPhotos, saveDemoDumpPhotos } from "@/lib/contentStore";
import {
  computeRowLayout,
  computeScatteredLayout,
  formatDumpDate,
  getVisiblePhotoIds,
  type DumpPhotoItem,
} from "@/lib/dump";
import {
  CanvasScatteredIcon,
  FilmstripRowIcon,
  ListViewIcon,
  ShieldIcon,
  UploadIcon,
} from "@/components/ui/Icons";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  DumpControlDock,
  type DumpViewMode,
} from "@/components/dump/DumpControlDock";
import { DumpLightbox } from "@/components/dump/DumpLightbox";
import { DumpListView } from "@/components/dump/DumpListView";
import { DumpStageStatus } from "@/components/dump/DumpStageStatus";
import { DumpUploadModal } from "@/components/dump/DumpUploadModal";
import {
  runMicroBurstEffect,
  useScrambleTitle,
} from "@/components/dump/dumpEffects";

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

const MIN_ZOOM = 0.45;
const MAX_ZOOM = 2.15;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function DumpCanvas() {
  const { user } = useAuth();
  const canUpload = Boolean(user);
  const adminMode = isAdmin(user);

  const [photos, setPhotos] = useState<DumpPhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [configured, setConfigured] = useState(false);
  const [usingSamples, setUsingSamples] = useState(false);

  const [viewMode, setViewMode] = useState<DumpViewMode>("scattered");
  const [camera, setCamera] = useState<CameraState>({ x: 0, y: 0, zoom: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [isTransitioningLayout, setIsTransitioningLayout] = useState(false);
  const [viewportSize, setViewportSize] = useState({ width: 1120, height: 620 });

  const [uploadOpen, setUploadOpen] = useState(false);
  const [lightboxId, setLightboxId] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef<CameraState>(camera);
  cameraRef.current = camera;

  // Pointer & pinch tracking refs
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    camX: number;
    camY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    vx: number;
    vy: number;
    moved: boolean;
  } | null>(null);
  const pinchStartRef = useRef<{
    distance: number;
    zoom: number;
  } | null>(null);
  const inertiaRafRef = useRef<number>(0);
  const suppressClickRef = useRef<boolean>(false);

  const [titleLine1, titleLine2] = useScrambleTitle("INFINITE", "DUMP");

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const response = await fetch("/api/dump/photos", { cache: "no-store" });
      const payload = (await response.json()) as {
        configured?: boolean;
        photos?: DumpPhotoItem[];
        error?: string;
      };

      if (!response.ok) {
        setFetchError(payload.error ?? "Gagal memuat galeri foto.");
        setPhotos([]);
        return;
      }

      const isConf = Boolean(payload.configured);
      setConfigured(isConf);

      if (!isConf) {
        setPhotos(loadDemoDumpPhotos());
        setUsingSamples(true);
      } else {
        setPhotos(payload.photos ?? []);
        setUsingSamples(false);
      }
    } catch {
      setFetchError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
      setPhotos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPhotos();
  }, [loadPhotos]);

  // Measure canvas stage for accurate viewport culling
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [viewMode, loading]);

  // Subtle monochrome micro-dot burst effect when switching Scattered <-> Row (mirrors reference video)
  const triggerMicroBurst = useCallback(() => {
    runMicroBurstEffect(particleCanvasRef.current);
  }, []);

  const handleDemoUpload = useCallback((newPhoto: DumpPhotoItem) => {
    setPhotos((prev) => {
      const next = [newPhoto, ...prev];
      saveDemoDumpPhotos(next);
      return next;
    });
  }, []);

  const handleUpdatePhotoCaption = useCallback(
    async (
      photoId: string,
      caption: string | null,
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!configured) {
        setPhotos((prev) => {
          const next = prev.map((p) => (p.id === photoId ? { ...p, caption } : p));
          saveDemoDumpPhotos(next);
          return next;
        });
        return { ok: true };
      }

      const res = await fetch(`/api/dump/photos/${encodeURIComponent(photoId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption }),
      });
      const json = (await res.json()) as { error?: string; caption?: string | null };
      if (!res.ok) {
        return { ok: false, error: json.error ?? "Gagal memperbarui foto." };
      }
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photoId ? { ...p, caption: json.caption ?? null } : p,
        ),
      );
      return { ok: true };
    },
    [configured],
  );

  const handleDeletePhoto = useCallback(
    async (photoId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!configured) {
        setPhotos((prev) => {
          const next = prev.filter((p) => p.id !== photoId);
          saveDemoDumpPhotos(next);
          return next;
        });
        setLightboxId(null);
        return { ok: true };
      }

      const res = await fetch(`/api/dump/photos/${encodeURIComponent(photoId)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        return { ok: false, error: json.error ?? "Gagal menghapus foto." };
      }
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      setLightboxId(null);
      return { ok: true };
    },
    [configured],
  );

  const scatteredLayouts = useMemo(() => computeScatteredLayout(photos), [photos]);
  const rowLayouts = useMemo(() => computeRowLayout(photos), [photos]);

  const activeLayouts = viewMode === "row" ? rowLayouts : scatteredLayouts;

  // Viewport culling: only render cards intersecting visible world box (+ transition margin)
  const visiblePhotoSet = useMemo(() => {
    const halfWorldW = viewportSize.width / 2 / camera.zoom;
    const halfWorldH = viewportSize.height / 2 / camera.zoom;
    const worldCenterX = -camera.x / camera.zoom;
    const worldCenterY = -camera.y / camera.zoom;

    const margin = isTransitioningLayout ? 900 : 260;
    const ids = getVisiblePhotoIds(
      photos,
      activeLayouts,
      {
        minX: worldCenterX - halfWorldW,
        maxX: worldCenterX + halfWorldW,
        minY: worldCenterY - halfWorldH,
        maxY: worldCenterY + halfWorldH,
      },
      margin,
    );
    return new Set(ids);
  }, [photos, activeLayouts, viewportSize, camera, isTransitioningLayout]);

  const switchCanvasLayout = (nextMode: DumpViewMode) => {
    if (nextMode === viewMode) return;
    if (inertiaRafRef.current) {
      window.cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = 0;
    }

    const switchingBetweenCanvasModes =
      (viewMode === "scattered" && nextMode === "row") ||
      (viewMode === "row" && nextMode === "scattered");

    setViewMode(nextMode);
    if (nextMode !== "list") {
      setCamera({ x: 0, y: 0, zoom: 1 });
    }

    if (switchingBetweenCanvasModes) {
      setIsTransitioningLayout(true);
      triggerMicroBurst();
      window.setTimeout(() => {
        setIsTransitioningLayout(false);
      }, 720);
    }
  };

  const resetCamera = useCallback(() => {
    if (inertiaRafRef.current) {
      window.cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = 0;
    }
    setCamera({ x: 0, y: 0, zoom: 1 });
  }, []);

  const adjustZoom = useCallback((deltaFactor: number) => {
    setCamera((prev) => {
      const nextZoom = clamp(Number((prev.zoom * deltaFactor).toFixed(3)), MIN_ZOOM, MAX_ZOOM);
      const ratio = nextZoom / prev.zoom;
      return {
        x: prev.x * ratio,
        y: prev.y * ratio,
        zoom: nextZoom,
      };
    });
  }, []);

  // Wheel zoom inside canvas (non-passive listener so scrolling over canvas zooms smoothly)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || viewMode === "list") return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = stage.getBoundingClientRect();
      const pointerX = event.clientX - rect.left - rect.width / 2;
      const pointerY = event.clientY - rect.top - rect.height / 2;

      // In horizontal row mode, horizontal trackpad swipe pans along the filmstrip
      if (viewMode === "row" && !event.ctrlKey && Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        setCamera((prev) => ({
          ...prev,
          x: prev.x - event.deltaX,
        }));
        return;
      }

      const zoomIntensity = event.ctrlKey ? 0.008 : 0.0018;
      const factor = Math.exp(-event.deltaY * zoomIntensity);

      setCamera((prev) => {
        const nextZoom = clamp(prev.zoom * factor, MIN_ZOOM, MAX_ZOOM);
        const scaleRatio = nextZoom / prev.zoom;
        return {
          zoom: nextZoom,
          x: pointerX - (pointerX - prev.x) * scaleRatio,
          y: pointerY - (pointerY - prev.y) * scaleRatio,
        };
      });
    };

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [viewMode]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if ((event.target as HTMLElement).closest("[data-canvas-ui='true']")) return;

    if (inertiaRafRef.current) {
      window.cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = 0;
    }

    activePointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = { distance: Math.max(1, dist), zoom: cameraRef.current.zoom };
      dragOriginRef.current = null;
      return;
    }

    dragOriginRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      camX: cameraRef.current.x,
      camY: cameraRef.current.y,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: performance.now(),
      vx: 0,
      vy: 0,
      moved: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(event.pointerId)) return;
    activePointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    // Two-finger pinch zoom
    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ratio = dist / pinchStartRef.current.distance;
      const nextZoom = clamp(pinchStartRef.current.zoom * ratio, MIN_ZOOM, MAX_ZOOM);
      setCamera((prev) => ({ ...prev, zoom: nextZoom }));
      return;
    }

    const drag = dragOriginRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) <= 6) return;
      drag.moved = true;
      setIsDragging(true);
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    drag.vx = (event.clientX - drag.lastX) / dt;
    drag.vy = (event.clientY - drag.lastY) / dt;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastTime = now;

    setCamera((prev) => ({
      ...prev,
      x: drag.camX + dx,
      y: viewMode === "row" ? drag.camY + dy * 0.25 : drag.camY + dy,
    }));
  };

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    activePointersRef.current.delete(event.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }

    const drag = dragOriginRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      if (drag.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);

        // Smooth inertia glide after releasing drag
        const reduceMotion =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (!reduceMotion && (Math.abs(drag.vx) > 0.08 || Math.abs(drag.vy) > 0.08)) {
          let vx = drag.vx * 14;
          let vy = viewMode === "row" ? 0 : drag.vy * 14;
          const step = () => {
            vx *= 0.91;
            vy *= 0.91;
            if (Math.hypot(vx, vy) < 0.35) {
              inertiaRafRef.current = 0;
              return;
            }
            setCamera((prev) => ({
              ...prev,
              x: prev.x + vx,
              y: prev.y + vy,
            }));
            inertiaRafRef.current = window.requestAnimationFrame(step);
          };
          inertiaRafRef.current = window.requestAnimationFrame(step);
        }
      }

      dragOriginRef.current = null;
      setIsDragging(false);
    }
  };

  const isOffCenter =
    Math.abs(camera.x) > 24 || Math.abs(camera.y) > 24 || Math.abs(camera.zoom - 1) > 0.04;

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#171614]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 pt-24 sm:pt-28 pb-16 sm:pb-24">
        {/* Micro Editorial Bar — selaras referensi video */}
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-[#7D786E] pb-6 sm:pb-8 border-b border-[#E5E0D5]">
          <span>IKASATU</span>
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            <span className="h-1 w-1 rounded-full bg-[#171614]" />
            <span className="h-1 w-1 rounded-full bg-[#B5AFA2]" />
            <span className="h-1 w-1 rounded-full bg-[#171614]" />
          </span>
          <span className="tabular-nums">2026</span>
        </div>

        {/* Giant Editorial Serif Header */}
        <header className="pt-7 sm:pt-10 pb-7 sm:pb-9 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-xl">
            <h1 className="font-dump-display uppercase text-[#171614] text-[clamp(56px,9vw,116px)] leading-[0.86] tracking-[-0.02em] select-none">
              <span className="block">{titleLine1}</span>
              <span className="block">{titleLine2}</span>
            </h1>
            <p className="mt-5 text-sm sm:text-[15px] leading-[1.6] text-[#5B564D] max-w-md">
              Ruang dokumentasi bersama anggota IKASATU di ITB
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end lg:gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {canUpload ? (
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="pressable inline-flex items-center gap-2 rounded-full bg-[#171614] px-5 py-2.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29]"
                >
                  <UploadIcon className="h-3.5 w-3.5" />
                  Dump foto
                </button>
              ) : null}
              {adminMode ? (
                <Link
                  href="/dump/admin"
                  className="pressable inline-flex items-center gap-1.5 rounded-full bg-white border border-[#DFD9CC] px-4 py-2.5 text-xs font-medium text-[#4F4B44] hover:border-[#171614] hover:text-[#171614]"
                >
                  <ShieldIcon className="h-3.5 w-3.5" />
                  Admin
                </Link>
              ) : null}
            </div>
            <p className="font-mono text-[11px] tracking-[0.06em] text-[#8B857B]">
              acads.ikasatu.itb / dump
            </p>
          </div>
        </header>

        {/* Subtle Notice ketika mode pratinjau lokal [Contoh] */}
        {!loading && usingSamples && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-[#E5E0D5] px-4 py-2.5 text-xs text-[#5B564D]">
            <p>
              <span className="font-mono uppercase tracking-[0.12em] text-[#171614] mr-2">
                [Pratinjau Contoh]
              </span>
              Menampilkan kartu contoh lokal karena variabel Supabase di{" "}
              <code className="font-mono text-[#171614]">.env.local</code> belum diisi.
            </p>
            {canUpload ? (
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="font-medium text-[#171614] underline underline-offset-4 hover:text-[#0358F7]"
              >
                Lihat alur unggah
              </button>
            ) : null}
          </div>
        )}

        <DumpStageStatus
          loading={loading}
          fetchError={fetchError}
          isEmpty={!loading && !fetchError && photos.length === 0}
          canUpload={canUpload}
          onRetry={() => void loadPhotos()}
          onOpenUpload={() => setUploadOpen(true)}
        />

        {/* Main View: Infinite Canvas / Row Filmstrip OR Accessible List View */}
        {!loading && !fetchError && photos.length > 0 && (
          <>
            {viewMode === "list" ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E4DFD4] p-1">
                    <button
                      type="button"
                      onClick={() => switchCanvasLayout("scattered")}
                      className="pressable inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#5B564D] hover:text-[#171614]"
                    >
                      <CanvasScatteredIcon className="h-3.5 w-3.5" />
                      Kanvas
                    </button>
                    <button
                      type="button"
                      onClick={() => switchCanvasLayout("row")}
                      className="pressable inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#5B564D] hover:text-[#171614]"
                    >
                      <FilmstripRowIcon className="h-3.5 w-3.5" />
                      Baris
                    </button>
                    <button
                      type="button"
                      onClick={() => switchCanvasLayout("list")}
                      aria-pressed="true"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#171614] px-3.5 py-1.5 text-xs font-medium text-[#F5F2EB]"
                    >
                      <ListViewIcon className="h-3.5 w-3.5" />
                      Daftar
                    </button>
                  </div>
                </div>

                <DumpListView photos={photos} onSelectPhoto={(id) => setLightboxId(id)} />
              </div>
            ) : (
              /* Framed Pure White Gallery Infinite Canvas Stage (matching reference video) */
              <div className="relative rounded-2xl sm:rounded-[26px] bg-[#171614] p-2 sm:p-3 shadow-window">
                <div
                  ref={stageRef}
                  role="region"
                  aria-label="Kanvas foto tak terbatas. Seret untuk menggeser, gulir untuk memperbesar, atau pilih mode daftar untuk navigasi alternatif."
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishPointer}
                  onPointerCancel={finishPointer}
                  className={`relative h-[66vh] min-h-[480px] sm:h-[72vh] sm:min-h-[560px] max-h-[780px] w-full overflow-hidden rounded-[14px] sm:rounded-[18px] bg-white touch-none select-none ${
                    isDragging ? "cursor-grabbing" : "cursor-grab"
                  }`}
                >
                  {/* Micro-dot transition burst canvas overlay */}
                  <canvas
                    ref={particleCanvasRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                  />

                  {/* Subtle top HUD inside canvas */}
                  <div
                    data-canvas-ui="true"
                    className="pointer-events-none absolute top-3.5 left-4 right-4 z-20 flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#F5F2EB] border border-[#E7E2D7] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#5B564D] tabular-nums">
                      <span>{photos.length} FOTO</span>
                      <span aria-hidden="true">•</span>
                      <span>{viewMode === "row" ? "BARIS RAPI" : "KANVAS BEBAS"}</span>
                    </span>

                    <span className="hidden sm:inline-flex items-center rounded-full bg-[#F5F2EB] border border-[#E7E2D7] px-3 py-1 font-mono text-[10px] tracking-[0.08em] text-[#7A756B]">
                      Seret geser • Scroll zoom • Klik foto perbesar
                    </span>
                  </div>

                  {/* World Camera Layer */}
                  <div
                    className="absolute left-1/2 top-1/2 will-change-transform"
                    style={{
                      transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
                      transformOrigin: "0 0",
                    }}
                  >
                    {photos.map((photo) => {
                      if (!visiblePhotoSet.has(photo.id)) return null;
                      const box = activeLayouts[photo.id];
                      if (!box) return null;
                      const dateLabel = formatDumpDate(photo.createdAt);

                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => {
                            if (suppressClickRef.current) return;
                            setLightboxId(photo.id);
                          }}
                          aria-label={`Buka foto tanggal ${dateLabel}${
                            photo.caption ? `: ${photo.caption}` : ""
                          }`}
                          style={{
                            width: `${box.width}px`,
                            height: `${box.height}px`,
                            transform: `translate3d(${box.x - box.width / 2}px, ${
                              box.y - box.height / 2
                            }px, 0) rotate(${box.rotation}deg)`,
                          }}
                          className={`group dump-card-transition absolute left-0 top-0 rounded-[4px] bg-white text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0358F7] flex flex-col items-center ${
                            viewMode === "row"
                              ? "p-0 border border-[#E8E4DC] shadow-subtle hover:z-10 hover:border-[#171614]"
                              : "pt-1.5 px-1.5 pb-0 border border-[#E8E4DC] shadow-subtle hover:z-10 hover:shadow-lift hover:border-[#171614]"
                          }`}
                        >
                          <div
                            style={{
                              width: `${box.imageWidth}px`,
                              height: `${box.imageHeight}px`,
                            }}
                            className="relative shrink-0 overflow-hidden rounded-[2px] bg-[#F2EFE8]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photo.thumbUrl}
                              alt={photo.caption ?? `Foto tanggal ${dateLabel}`}
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </div>

                          {viewMode === "scattered" ? (
                            <div className="h-[28px] w-full px-0.5 flex items-center justify-between gap-2 shrink-0">
                              <span className="truncate text-[10px] text-[#5B564D]">
                                {photo.caption ?? "Dokumentasi Ikasatu"}
                              </span>
                              <span className="shrink-0 font-mono text-[9px] text-[#8E887E]">
                                {dateLabel}
                              </span>
                            </div>
                          ) : (
                            <span className="pointer-events-none absolute inset-x-1.5 bottom-1.5 truncate rounded bg-[#171614]/80 px-2 py-0.5 font-mono text-[9px] text-[#F5F2EB] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                              {dateLabel}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <DumpControlDock
                    viewMode={viewMode}
                    zoom={camera.zoom}
                    isOffCenter={isOffCenter}
                    canUpload={canUpload}
                    onSwitchMode={switchCanvasLayout}
                    onZoomIn={() => adjustZoom(1.22)}
                    onZoomOut={() => adjustZoom(1 / 1.22)}
                    onResetCamera={resetCamera}
                    onOpenUpload={() => setUploadOpen(true)}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Upload & Lightbox Modals */}
      <DumpUploadModal
        open={uploadOpen && canUpload}
        configured={configured}
        onClose={() => setUploadOpen(false)}
        onDemoUpload={handleDemoUpload}
      />

      <DumpLightbox
        photos={photos}
        activeId={lightboxId}
        configured={configured}
        onClose={() => setLightboxId(null)}
        onSelectId={(id) => setLightboxId(id)}
        onUpdateCaption={handleUpdatePhotoCaption}
        onDeletePhoto={handleDeletePhoto}
      />
    </div>
  );
}
