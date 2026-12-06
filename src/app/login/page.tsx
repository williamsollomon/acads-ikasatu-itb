import type { Metadata } from "next";
import { LoginPanel } from "@/components/auth/LoginPanel";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk atau daftar akun Anggota / Admin Acads Ikasatu ITB.",
};

export default function LoginPage() {
  return (
    <div className="pt-28 sm:pt-36 pb-24 px-4 sm:px-8">
      <LoginPanel />
    </div>
  );
}
