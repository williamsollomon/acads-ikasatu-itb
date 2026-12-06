import type { Metadata } from "next";
import { members } from "@/data/members";
import { AnggotaBoard } from "@/components/anggota/AnggotaBoard";

export const metadata: Metadata = {
  title: "Anggota",
  description:
    "Direktori anggota Ikatan Alumni Santo Thomas 1 di Institut Teknologi Bandung per angkatan dan fakultas.",
};

export default function AnggotaPage() {
  return <AnggotaBoard items={members} />;
}
