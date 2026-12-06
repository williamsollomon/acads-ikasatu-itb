"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { siteConfig } from "@/data/site";
import { useAuth } from "@/components/auth/AuthProvider";
import { ContactUsButton } from "@/components/layout/ContactModal";
import { UserIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function updateProgress() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setScrollProgress(pct);
    }

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header className="fixed top-4 sm:top-5 left-0 right-0 z-50 flex flex-col items-center px-4 pointer-events-none">
      <nav
        aria-label="Navigasi utama"
        className="pointer-events-auto relative overflow-hidden flex items-center justify-between gap-3 sm:gap-4 bg-white/85 backdrop-blur-xl border border-hairline rounded-full pl-4 sm:pl-5 pr-2 py-2 shadow-nav max-w-5xl w-full sm:w-auto"
      >
        {/* Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-[2px] bg-black/80 transition-none"
          style={{ width: `${scrollProgress}%` }}
        />

        {/* Logo ITB + Teks Acads */}
        <Link
          href="/academic"
          className="pressable flex items-center gap-2.5 text-ink font-medium tracking-tight text-[16px] sm:text-[17px] shrink-0"
          aria-label={`${siteConfig.name} — Beranda Akademik`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={siteConfig.media.itbLogo}
            alt={siteConfig.media.itbLogoAlt}
            width={22}
            height={22}
            className="h-[22px] w-[22px] object-contain"
          />
          <span>{siteConfig.shortName}</span>
        </Link>

        {/* Clean Nav Links Desktop */}
        <div className="hidden sm:flex items-center gap-3.5 lg:gap-4 text-sm shrink-0">
          {siteConfig.navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "pressable transition-colors whitespace-nowrap",
                  isActive ? "text-ink font-medium" : "text-muted hover:text-ink"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Tombol Masuk / Section Profil — Tepat di antara Dump dan Tag IKASATU */}
        {user ? (
          <Link
            href="/profil"
            aria-current={pathname.startsWith("/profil") ? "page" : undefined}
            className={cn(
              "hidden sm:inline-flex pressable items-center gap-1.5 text-sm whitespace-nowrap shrink-0 transition-colors",
              pathname.startsWith("/profil")
                ? "text-ink font-medium"
                : "text-muted hover:text-ink"
            )}
            title={`Profil ${user.role === "admin" ? "Admin" : "Anggota"}: ${user.name}`}
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-1.5 w-1.5 rounded-full shrink-0",
                user.role === "admin" ? "bg-diaBlue" : "bg-emerald-500"
              )}
            />
            <span>Profil</span>
          </Link>
        ) : (
          <Link
            href="/login"
            aria-current={pathname.startsWith("/login") ? "page" : undefined}
            className={cn(
              "hidden sm:inline-flex pressable items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors",
              pathname.startsWith("/login")
                ? "bg-ink text-white border-ink"
                : "bg-canvas text-ink border-hairline hover:border-ink"
            )}
          >
            <UserIcon className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>Masuk</span>
          </Link>
        )}

        {/* Subtle Monospace Identity Indicator */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-canvas border border-hairline text-[10px] font-mono text-subtle shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          <span>IKASATU</span>
        </div>

        {/* Solid Black Pill CTA (Desktop) */}
        <ContactUsButton className="hidden sm:inline-flex pressable bg-ink text-white text-xs sm:text-sm font-medium px-4 sm:px-5 py-2.5 rounded-full hover:bg-neutral-800 whitespace-nowrap">
          {siteConfig.contactUs.label}
        </ContactUsButton>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-panel"
          aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="sm:hidden pressable inline-flex h-9 w-9 items-center justify-center rounded-full bg-canvas border border-hairline text-ink"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
            {menuOpen ? (
              <path
                d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M4.5 8.5H19.5M4.5 15.5H19.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile Floating Menu Panel */}
      {menuOpen ? (
        <div
          id="mobile-nav-panel"
          className="sm:hidden pointer-events-auto mt-2.5 w-full max-w-2xl rounded-3xl bg-white/95 backdrop-blur-xl border border-hairline p-4 shadow-nav"
        >
          <nav aria-label="Navigasi ponsel" className="flex flex-col gap-1">
            {siteConfig.navigation.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "pressable rounded-2xl px-4 py-2.5 text-sm",
                    isActive ? "bg-canvas font-medium text-ink" : "text-muted hover:text-ink"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2 mt-1 border-t border-hairline space-y-2">
              {user ? (
                <div className="flex items-center gap-2">
                  <Link
                    href="/profil"
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "pressable flex-1 rounded-full border px-4 py-2.5 text-xs font-medium text-center truncate",
                      pathname.startsWith("/profil")
                        ? "bg-ink text-white border-ink"
                        : "bg-canvas border-hairline text-ink"
                    )}
                  >
                    Profil ({user.role === "admin" ? "Admin" : user.name.split(" ")[0]})
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void logout();
                    }}
                    className="pressable rounded-full border border-hairline px-3.5 py-2.5 text-xs font-medium text-muted hover:text-ink"
                  >
                    Keluar
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="pressable flex w-full items-center justify-center gap-1.5 rounded-full bg-canvas border border-hairline px-5 py-2.5 text-sm font-medium text-ink"
                >
                  <UserIcon className="h-4 w-4" strokeWidth={1.6} />
                  <span>Masuk / Daftar Anggota</span>
                </Link>
              )}
              <ContactUsButton
                onAfterClick={() => setMenuOpen(false)}
                className="pressable flex w-full items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
              >
                {siteConfig.contactUs.label}
              </ContactUsButton>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
