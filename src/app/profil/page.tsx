import type { Metadata } from "next";
import { AccountDashboard } from "@/components/auth/AccountDashboard";

export const metadata: Metadata = {
  title: "Profil",
  description:
    "Kelola profil akun, program studi, tampilan spotlight, tag, dan hak akses Acads Ikasatu ITB.",
};

export default function ProfilPage() {
  return (
    <div className="pt-28 sm:pt-36 pb-24 px-4 sm:px-8">
      <AccountDashboard />
    </div>
  );
}
