"use client";

import Link from "next/link";
import { siteConfig } from "@/data/site";
import { isAdmin } from "@/lib/auth";
import { useAuth } from "@/components/auth/AuthProvider";
import { ContactUsButton } from "@/components/layout/ContactModal";
import { useSiteMedia } from "@/components/layout/SiteMediaProvider";
import { EditIcon } from "@/components/ui/Icons";

export function Footer() {
  const { user } = useAuth();
  const { media, openMediaEditor } = useSiteMedia();
  const adminMode = isAdmin(user);

  return (
    <footer className="relative border-t border-hairline bg-white overflow-hidden">
      {/* Foto Grup Latar Belakang Footer dengan Lapisan Putih Lembut Solid (0 Gradient) */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={media.footerBgUrl}
          alt=""
          className="h-full w-full object-cover object-center opacity-25"
        />
        <div className="absolute inset-0 bg-white/75" />
      </div>

      <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-8 py-20 sm:py-28">
        <div className="max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted mb-4">
            {siteConfig.organization}
          </p>
          <h2 className="hero-display text-ink mb-8">
            {siteConfig.tagline}
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <ContactUsButton className="pressable inline-flex items-center justify-center bg-ink text-white text-sm font-medium px-8 py-4 rounded-full hover:bg-neutral-800">
              {siteConfig.contactUs.label}
            </ContactUsButton>
            {adminMode ? (
              <button
                type="button"
                onClick={() => openMediaEditor("footerBg")}
                className="pressable inline-flex items-center gap-1.5 rounded-full bg-white border border-hairline px-5 py-3.5 text-xs sm:text-sm font-medium text-ink shadow-subtle hover:border-ink"
              >
                <EditIcon className="h-3.5 w-3.5" />
                <span>Edit Background Footer</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-16 sm:mt-20 pt-8 border-t border-hairline flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-muted font-mono">
          <div className="flex items-center gap-2.5 text-ink font-sans font-medium text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={siteConfig.media.itbLogo}
              alt={siteConfig.media.itbLogoAlt}
              width={20}
              height={20}
              className="h-5 w-5 object-contain"
            />
            <span>{siteConfig.name}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 uppercase">
            {siteConfig.footerNavigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-ink transition-colors"
              >
                {item.label}
              </Link>
            ))}
            {!siteConfig.contacts.email.isPlaceholder ? (
              <a
                href={siteConfig.contacts.email.href}
                className="hover:text-ink transition-colors"
              >
                {siteConfig.contacts.email.label}
              </a>
            ) : null}
            {siteConfig.contacts.socials
              .filter((social) => !social.isPlaceholder)
              .map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  className="hover:text-ink transition-colors"
                >
                  {social.label}
                </a>
              ))}
            <span className="text-subtle tabular-nums">&copy; 2026 ACADS IKASATU ITB</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
