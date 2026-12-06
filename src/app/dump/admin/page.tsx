import type { Metadata } from "next";
import { DumpAdminBoard } from "@/components/dump/DumpAdminBoard";

export const metadata: Metadata = {
  title: "Moderasi Dump",
  description: "Panel moderasi foto kiriman pengunjung untuk admin Acads Ikasatu ITB.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DumpAdminPage() {
  return <DumpAdminBoard />;
}
