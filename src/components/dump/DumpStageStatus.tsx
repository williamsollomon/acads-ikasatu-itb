"use client";

import Link from "next/link";
import { UploadIcon } from "@/components/ui/Icons";

interface DumpStageStatusProps {
  loading: boolean;
  fetchError: string | null;
  isEmpty: boolean;
  canUpload: boolean;
  onRetry: () => void;
  onOpenUpload: () => void;
}

export function DumpStageStatus({
  loading,
  fetchError,
  isEmpty,
  canUpload,
  onRetry,
  onOpenUpload,
}: DumpStageStatusProps) {
  if (loading) {
    return (
      <div
        aria-busy="true"
        className="rounded-2xl sm:rounded-[26px] bg-[#171614] p-2 sm:p-3 shadow-window"
      >
        <div className="h-[64vh] min-h-[460px] rounded-[14px] sm:rounded-[18px] bg-white flex flex-col items-center justify-center gap-4 p-8">
          <div className="grid grid-cols-3 gap-4 w-full max-w-md opacity-60">
            <div className="h-28 rounded-md bg-[#EFECE4] animate-pulse" />
            <div className="h-36 rounded-md bg-[#E7E3D9] animate-pulse mt-4" />
            <div className="h-24 rounded-md bg-[#EFECE4] animate-pulse" />
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#7A756B]">
            Memuat kanvas foto...
          </p>
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="rounded-2xl sm:rounded-[26px] bg-[#171614] p-2 sm:p-3 shadow-window">
        <div className="min-h-[420px] rounded-[14px] sm:rounded-[18px] bg-white flex flex-col items-center justify-center text-center p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#C96442]">
            GAGAL MEMUAT
          </p>
          <h2 className="mt-2 font-dump-display text-4xl text-[#171614]">
            Kanvas Tidak Dapat Dibuka
          </h2>
          <p className="mt-2 text-sm text-[#5B564D] max-w-md">{fetchError}</p>
          <button
            type="button"
            onClick={onRetry}
            className="pressable mt-6 rounded-full bg-[#171614] px-5 py-2.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29]"
          >
            Coba muat ulang
          </button>
        </div>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-2xl sm:rounded-[26px] bg-[#171614] p-2 sm:p-3 shadow-window">
        <div className="min-h-[460px] rounded-[14px] sm:rounded-[18px] bg-white flex flex-col items-center justify-center text-center p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7A756B]">
            KANVAS MASIH KOSONG
          </p>
          <h2 className="mt-2 font-dump-display text-4xl sm:text-5xl text-[#171614]">
            Belum Ada Foto Disetujui
          </h2>
          <p className="mt-3 text-sm text-[#5B564D] max-w-md">
            Kirim foto kegiatan atau kebersamaan anggota Ikasatu ITB. Setelah disetujui
            admin, foto akan langsung muncul di kanvas ini.
          </p>
          {canUpload ? (
            <button
              type="button"
              onClick={onOpenUpload}
              className="pressable mt-6 inline-flex items-center gap-2 rounded-full bg-[#171614] px-5 py-2.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29]"
            >
              <UploadIcon className="h-3.5 w-3.5" />
              Jadilah yang pertama Dump foto
            </button>
          ) : (
            <Link
              href="/login"
              className="pressable mt-6 inline-flex items-center gap-2 rounded-full bg-[#171614] px-5 py-2.5 text-xs font-medium text-[#F5F2EB] hover:bg-[#2F2D29]"
            >
              Masuk untuk unggah foto
            </Link>
          )}
        </div>
      </div>
    );
  }

  return null;
}
