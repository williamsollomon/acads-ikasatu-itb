import type { Metadata } from "next";
import { members } from "@/data/members";
import { AnggotaBoard } from "@/components/anggota/AnggotaBoard";

export const metadata: Metadata = {
  title: "Anggota",
  description:
    "Direktori Penanggung Jawab (PJ) dan Anggota Ikatan Alumni Santo Thomas 1 ITB Angkatan 2026.",
};

export default function AnggotaPage() {
  return <AnggotaBoard items={members} />;
}
