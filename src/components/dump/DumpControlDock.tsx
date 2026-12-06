"use client";

import {
  CanvasScatteredIcon,
  CenterFocusIcon,
  FilmstripRowIcon,
  ListViewIcon,
  MinusIcon,
  PlusIcon,
  UploadIcon,
} from "@/components/ui/Icons";

export type DumpViewMode = "scattered" | "row" | "list";

interface DumpControlDockProps {
  viewMode: DumpViewMode;
  zoom: number;
  isOffCenter: boolean;
  canUpload: boolean;
  onSwitchMode: (mode: DumpViewMode) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetCamera: () => void;
  onOpenUpload: () => void;
}

export function DumpControlDock({
  viewMode,
  zoom,
  isOffCenter,
  canUpload,
  onSwitchMode,
  onZoomIn,
  onZoomOut,
  onResetCamera,
  onOpenUpload,
}: DumpControlDockProps) {
  return (
    <div
      data-canvas-ui="true"
      className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-24px)]"
    >
      <div className="flex items-center gap-1 sm:gap-1.5 rounded-full bg-white/95 backdrop-blur-sm border border-[#E2DDD2] px-1.5 py-1.5 shadow-nav whitespace-nowrap">
        {/* Layout Mode Toggle: Scattered | Horizontal Row | Accessible List */}
        <div
          role="group"
          aria-label="Pilih tata letak galeri"
          className="flex items-center gap-0.5 rounded-full bg-[#F5F2EB] p-0.5 shrink-0"
        >
          <button
            type="button"
            onClick={() => onSwitchMode("scattered")}
            aria-pressed={viewMode === "scattered"}
            title="Kanvas Bebas"
            aria-label="Mode Kanvas Bebas"
            className={`pressable inline-flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 ${
              viewMode === "scattered"
                ? "bg-[#171614] text-[#F5F2EB]"
                : "text-[#5B564D] hover:text-[#171614]"
            }`}
          >
            <CanvasScatteredIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Kanvas</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode("row")}
            aria-pressed={viewMode === "row"}
            title="Rapikan menjadi baris horizontal"
            aria-label="Rapikan menjadi baris horizontal"
            className={`pressable inline-flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 ${
              viewMode === "row"
                ? "bg-[#171614] text-[#F5F2EB]"
                : "text-[#5B564D] hover:text-[#171614]"
            }`}
          >
            <FilmstripRowIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Rapikan</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode("list")}
            aria-pressed={false}
            title="Tampilan daftar aksesibel"
            aria-label="Tampilan daftar aksesibel"
            className="pressable inline-flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-full text-[11px] font-medium text-[#5B564D] hover:text-[#171614] whitespace-nowrap shrink-0"
          >
            <ListViewIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Daftar</span>
          </button>
        </div>

        <span className="h-4 w-px bg-[#E5E0D5] shrink-0" aria-hidden="true" />

        {/* Zoom & Recenter Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Perkecil kanvas"
            title="Perkecil"
            className="pressable inline-flex h-8 w-8 items-center justify-center rounded-full text-[#171614] hover:bg-[#F5F2EB] shrink-0"
          >
            <MinusIcon className="h-3.5 w-3.5" />
          </button>
          <span className="hidden sm:inline-block min-w-[40px] text-center font-mono text-[11px] text-[#5B564D] tabular-nums shrink-0">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="Perbesar kanvas"
            title="Perbesar"
            className="pressable inline-flex h-8 w-8 items-center justify-center rounded-full text-[#171614] hover:bg-[#F5F2EB] shrink-0"
          >
            <PlusIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetCamera}
            aria-label="Kembali ke tengah"
            title="Kembali ke tengah"
            className={`pressable inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${
              isOffCenter
                ? "bg-[#F5F2EB] text-[#171614] border border-[#DDD7C9]"
                : "text-[#5B564D] hover:bg-[#F5F2EB] hover:text-[#171614]"
            }`}
          >
            <CenterFocusIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden lg:inline">Kembali ke tengah</span>
          </button>
        </div>

        {canUpload ? (
          <>
            <span
              className="hidden sm:inline-block h-4 w-px bg-[#E5E0D5] shrink-0"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={onOpenUpload}
              className="pressable hidden sm:inline-flex h-8 items-center gap-1.5 rounded-full bg-[#171614] px-3.5 text-[11px] font-medium text-[#F5F2EB] hover:bg-[#2F2D29] whitespace-nowrap shrink-0"
            >
              <UploadIcon className="h-3.5 w-3.5 shrink-0" />
              Dump foto
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
