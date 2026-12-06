import type { AchievementItem } from "@/data/achievements";
import {
  EditIcon,
  ExternalArrowIcon,
  FlagIcon,
  TrashIcon,
  TrophyIcon,
  UserIcon,
} from "@/components/ui/Icons";

export interface AchievementCardProps {
  item: AchievementItem;
  canDirectEdit?: boolean;
  canRequestChange?: boolean;
  onEdit?: (item: AchievementItem) => void;
  onDelete?: (item: AchievementItem) => void;
  onRequestChange?: (item: AchievementItem) => void;
}

export function AchievementCard({
  item,
  canDirectEdit = false,
  canRequestChange = false,
  onEdit,
  onDelete,
  onRequestChange,
}: AchievementCardProps) {
  return (
    <article className="group flex flex-col rounded-[28px] bg-white border border-hairline p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-[0_6px_16px_-10px_rgba(0,0,0,0.08)] hover:border-neutral-300 transition-[box-shadow,border-color] duration-200">
      {/* Thumbnail Rasio 4:3 */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-canvas border border-hairline mb-5">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt={item.imageAlt ?? item.title}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-hairline text-subtle">
              <TrophyIcon />
            </div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-subtle">
              {item.isExample ? "Placeholder Foto Dokumentasi" : "Foto belum tersedia"}
            </span>
          </div>
        )}
      </div>

      {/* Isi Kartu */}
      <div className="flex flex-1 flex-col px-1">
        <h3 className="text-xl sm:text-[22px] font-medium tracking-[-0.02em] leading-snug text-ink">
          {item.title}
        </h3>

        {/* Daftar Penerima */}
        {item.recipients.length > 0 ? (
          <ul className="mt-4 space-y-2" aria-label="Daftar penerima pencapaian">
            {item.recipients.map((recipient) => (
              <li
                key={recipient}
                className="flex items-center gap-2.5 text-sm text-ink/90"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-canvas border border-hairline text-muted"
                >
                  <UserIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
                </span>
                <span className="font-medium leading-snug">{recipient}</span>
              </li>
            ))}
          </ul>
        ) : null}

        {/* Deskripsi Singkat */}
        <p className="mt-4 flex-1 text-sm sm:text-[15px] leading-relaxed text-muted">
          {item.description}
        </p>

        {/* Tombol Bawah */}
        <div className="mt-6 pt-2">
          {item.detailUrl ? (
            <a
              href={item.detailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-white hover:bg-neutral-800"
            >
              <span>Lihat selengkapnya</span>
              <ExternalArrowIcon />
            </a>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                disabled
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-canvas border border-hairline px-5 text-sm font-medium text-subtle cursor-not-allowed"
              >
                Lihat selengkapnya
              </button>
              {item.isExample ? (
                <p className="text-center font-mono text-[10px] text-subtle">
                  Tautan detail belum diisi di src/data/achievements.ts
                </p>
              ) : null}
            </div>
          )}

          {canDirectEdit ? (
            <div className="mt-3 pt-3 border-t border-hairline flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => onEdit?.(item)}
                className="pressable inline-flex items-center gap-1 rounded-full bg-canvas border border-hairline px-3 py-1.5 text-xs font-medium text-ink hover:border-ink"
              >
                <EditIcon className="h-3 w-3" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDelete?.(item)}
                className="pressable inline-flex items-center gap-1 rounded-full border border-hairline px-3 py-1.5 text-xs font-medium text-[#9B3B1E] hover:bg-canvas"
              >
                <TrashIcon className="h-3 w-3" />
                Hapus
              </button>
            </div>
          ) : canRequestChange ? (
            <div className="mt-3 pt-3 border-t border-hairline flex justify-end">
              <button
                type="button"
                onClick={() => onRequestChange?.(item)}
                className="pressable inline-flex items-center gap-1.5 rounded-full bg-canvas border border-hairline px-3 py-1.5 text-[11px] font-medium text-muted hover:border-ink hover:text-ink"
              >
                <FlagIcon className="h-3 w-3" />
                Ajukan Edit / Hapus (Izin Admin)
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
