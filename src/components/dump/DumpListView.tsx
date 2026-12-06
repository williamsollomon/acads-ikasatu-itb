"use client";

import { formatDumpDate, type DumpPhotoItem } from "@/lib/dump";
import { FlagIcon } from "@/components/ui/Icons";

interface DumpListViewProps {
  photos: DumpPhotoItem[];
  onSelectPhoto: (id: string) => void;
}

export function DumpListView({ photos, onSelectPhoto }: DumpListViewProps) {
  return (
    <section
      aria-label="Daftar foto kiriman (tampilan aksesibel)"
      className="rounded-2xl sm:rounded-3xl bg-white border border-[#E4DFD4] p-5 sm:p-8 shadow-subtle"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 mb-6 border-b border-[#ECE8DF]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7A756B]">
            TAMPILAN DAFTAR AKSESIBEL
          </p>
          <h2 className="mt-1 font-dump-display text-3xl sm:text-4xl text-[#171614] leading-none">
            Semua Dokumentasi
          </h2>
        </div>
        <p className="font-mono text-xs text-[#7A756B] tabular-nums">
          {photos.length} foto ditampilkan
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {photos.map((photo) => {
          const dateLabel = formatDumpDate(photo.createdAt);
          return (
            <article
              key={photo.id}
              className="group flex flex-col rounded-xl bg-[#FAF8F4] border border-[#E7E2D7] overflow-hidden hover:border-[#171614] transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectPhoto(photo.id)}
                className="relative aspect-[4/3] w-full bg-[#EFECE4] overflow-hidden text-left focus-visible:outline-none"
                aria-label={`Perbesar foto tanggal ${dateLabel}${
                  photo.caption ? `: ${photo.caption}` : ""
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.thumbUrl}
                  alt={photo.caption ?? `Foto kiriman tanggal ${dateLabel}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>

              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div>
                  <p className="font-mono text-[11px] text-[#7A756B]">{dateLabel}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#171614]">
                    {photo.caption ?? "Tanpa keterangan."}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#EAE5DA]">
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(photo.id)}
                    className="text-xs font-medium text-[#171614] underline underline-offset-4 hover:text-[#0358F7]"
                  >
                    Perbesar foto
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(photo.id)}
                    className="inline-flex items-center gap-1 text-[11px] text-[#7A756B] hover:text-[#171614]"
                    aria-label={`Laporkan foto tanggal ${dateLabel}`}
                  >
                    <FlagIcon className="h-3 w-3" />
                    Laporkan
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
