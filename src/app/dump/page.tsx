import type { Metadata } from "next";
import { DumpCanvas } from "@/components/dump/DumpCanvas";

export const metadata: Metadata = {
  title: "Dump",
  description:
    "Kanvas foto tak terbatas berisi dokumentasi bersama anggota Ikasatu di ITB.",
};

export default function DumpPage() {
  return <DumpCanvas />;
}
