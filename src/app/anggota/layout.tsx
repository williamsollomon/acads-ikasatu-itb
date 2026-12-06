import type { ReactNode } from "react";
import { Cinzel, Cormorant_Garamond, Jost } from "next/font/google";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-anggota-display",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-anggota-serif",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-anggota-body",
  display: "swap",
});

export default function AnggotaLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${cinzel.variable} ${cormorant.variable} ${jost.variable}`}>
      {children}
    </div>
  );
}
