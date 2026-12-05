import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Dump",
  description: "Kanvas foto bersama anggota Ikasatu ITB.",
};

export default function DumpPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-32 sm:pt-40 pb-24">
      <div className="max-w-2xl space-y-6">
        <span className="font-mono text-xs uppercase tracking-widest text-subtle block">
          04 / DOKUMENTASI BERSAMA
        </span>
        <h1 className="hero-display text-ink">Dump.</h1>
        <p className="text-[17px] sm:text-[18px] leading-[1.6] text-muted">
          Kanvas tak terbatas berisi foto kiriman anggota Ikasatu di ITB, lengkap dengan tampilan
          daftar aksesibel, tombol Rapikan menjadi baris horizontal, serta moderasi Supabase pada
          Tahap 5.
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
