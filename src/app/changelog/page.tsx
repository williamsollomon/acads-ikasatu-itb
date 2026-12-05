import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Changelog",
  description: "Catatan pembaruan website Acads Ikasatu ITB.",
};

export default function ChangelogPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-32 sm:pt-40 pb-24">
      <div className="space-y-6 border-b border-hairline pb-12">
        <span className="font-mono text-xs uppercase tracking-widest text-subtle block">
          05 / RIWAYAT PEMBARUAN
        </span>
        <h1 className="hero-display text-ink">Changelog.</h1>
        <p className="text-[17px] sm:text-[18px] leading-[1.6] text-muted">
          Catatan perkembangan fitur, pembaruan kurikulum, dan pemeliharaan Acads Ikasatu ITB yang
          akan dilengkapi dengan navigasi lompat per bulan pada Tahap 6.
        </p>
        <div className="pt-2">
          <Link
            href="/academic"
            className="pressable inline-flex items-center justify-center rounded-full bg-white border border-hairline px-6 py-3 text-sm font-medium text-ink hover:border-neutral-300"
          >
            Kembali ke Academic
          </Link>
        </div>
      </div>
    </div>
  );
}
