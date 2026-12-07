"use client";

import { isAdmin } from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSiteMedia } from "@/components/layout/SiteMediaProvider";
import { EditIcon } from "@/components/ui/Icons";

export function HeroBackgroundLayer() {
  const { user } = useAuth();
  const { media, openMediaEditor } = useSiteMedia();
  const adminMode = isAdmin(user);

  return (
    <>
      {/* Background Foto Grup + Lapisan Putih Lembut Solid */}
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={media.heroBgUrl}
          alt=""
          className="h-full w-full object-cover object-center opacity-[0.14]"
        />
        <div className="absolute inset-0 bg-canvas/75 backdrop-blur-[2px]" />
      </div>

      {adminMode ? (
        <div className="absolute top-24 right-4 sm:right-8 z-20">
          <button
            type="button"
            onClick={() => openMediaEditor("heroBg")}
            className="pressable inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-md border border-hairline px-3.5 py-1.5 text-xs font-medium text-ink shadow-subtle hover:border-ink"
          >
            <EditIcon className="h-3.5 w-3.5" />
            <span>Edit Background Hero</span>
          </button>
        </div>
      ) : null}
    </>
  );
}
