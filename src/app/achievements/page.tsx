import type { Metadata } from "next";
import { achievements } from "@/data/achievements";
import { AchievementsBoard } from "@/components/achievements/AchievementsBoard";

export const metadata: Metadata = {
  title: "Achievements",
  description:
    "Catatan pencapaian dan prestasi anggota Ikatan Alumni Santo Thomas 1 di Institut Teknologi Bandung.",
};

export default function AchievementsPage() {
  return <AchievementsBoard items={achievements} />;
}
