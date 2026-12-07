"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { FacultyCode } from "@/data/faculties";
import { prepareImageForUpload } from "@/lib/clientUpload";
import type { MemberItem } from "@/data/members";
import {
  DEFAULT_COSMETIC_TAGS,
  slugifyTagLabel,
  type AccessTag,
  type AccountRole,
  type AuthUser,
  type CosmeticTagItem,
  type CosmeticTagTone,
} from "@/lib/auth";
import {
  adminAddDemoCosmeticTag,
  adminAddDemoMember,
  adminDeleteDemoMember,
  adminUpdateDemoMember,
  loadDemoState,
  loginDemoAccount,
  registerDemoMember,
  resolveDemoAuthUser,
  saveDemoState,
  updateDemoSelfProfile,
} from "@/lib/demoStore";

interface RegisterInput {
  inviteCode: string;
  name: string;
  year: number;
  faculty: FacultyCode;
  major: string;
  email: string;
  password: string;
}

interface AdminNewMemberInput {
  email: string;
  password: string;
  name: string;
  year: number;
  faculty: FacultyCode;
  major: string;
  accountRole: AccountRole;
  roleType: "pj" | "anggota";
  cosmeticTags: string[];
  accessTags: AccessTag[];
}

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: AuthUser | null;
  membersList: MemberItem[];
  tagCatalog: CosmeticTagItem[];
  refreshAll: () => Promise<void>;
  login: (
    email: string,
    password: string,
    expectedRole?: AccountRole,
  ) => Promise<{ ok: boolean; error?: string }>;
  register: (input: RegisterInput) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateSelfProfile: (
    patch: Record<string, unknown>,
  ) => Promise<{ ok: boolean; error?: string }>;
  uploadProfileMedia: (
    file: File,
    kind: "avatar" | "bg",
  ) => Promise<{ ok: boolean; url?: string; error?: string }>;
  adminUpdateMember: (
    memberId: string,
    patch: Partial<MemberItem> & {
      accountRole?: AccountRole;
      cosmeticTags?: string[];
      accessTags?: AccessTag[];
    },
  ) => Promise<{ ok: boolean; error?: string }>;
  adminCreateMember: (
    input: AdminNewMemberInput,
  ) => Promise<{ ok: boolean; error?: string }>;
  adminDeleteMember: (memberId: string) => Promise<{ ok: boolean; error?: string }>;
  adminAddCosmeticTag: (
    label: string,
    tone: CosmeticTagTone,
  ) => Promise<{ ok: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fileToCompactDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar."));
      el.src = objectUrl;
    });

    const maxEdge = 900;
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas browser tidak tersedia.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.8);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [membersList, setMembersList] = useState<MemberItem[]>([]);
  const [tagCatalog, setTagCatalog] = useState<CosmeticTagItem[]>([
    ...DEFAULT_COSMETIC_TAGS,
  ]);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sessionRes, membersRes] = await Promise.all([
        fetch("/api/auth/session", { cache: "no-store" }),
        fetch("/api/members", { cache: "no-store" }),
      ]);

      const sessionJson = (await sessionRes.json()) as {
        configured?: boolean;
        user?: AuthUser | null;
      };
      const membersJson = (await membersRes.json()) as {
        configured?: boolean;
        members?: MemberItem[];
        tagCatalog?: CosmeticTagItem[];
      };

      const isConf = Boolean(sessionJson.configured);
      setConfigured(isConf);

      if (isConf) {
        setUser(sessionJson.user ?? null);
        if (Array.isArray(membersJson.members)) {
          setMembersList(membersJson.members);
        }
        if (Array.isArray(membersJson.tagCatalog) && membersJson.tagCatalog.length > 0) {
          setTagCatalog(membersJson.tagCatalog);
        }
      } else {
        const demo = loadDemoState();
        setUser(resolveDemoAuthUser(demo));
        setMembersList(demo.members);
        setTagCatalog(demo.tagCatalog);
      }
    } catch {
      const demo = loadDemoState();
      setConfigured(false);
      setUser(resolveDemoAuthUser(demo));
      setMembersList(demo.members);
      setTagCatalog(demo.tagCatalog);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const login = useCallback(
    async (email: string, password: string, expectedRole?: AccountRole) => {
      if (!configured) {
        const demo = loadDemoState();
        const result = loginDemoAccount(demo, email, password, expectedRole);
        if (!result.user) {
          return { ok: false, error: result.error ?? "Gagal login simulasi." };
        }
        setUser(result.user);
        setMembersList(result.state.members);
        setTagCatalog(result.state.tagCatalog);
        return { ok: true };
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, expectedRole }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        return { ok: false, error: json.error ?? "Gagal masuk." };
      }
      await refreshAll();
      return { ok: true };
    },
    [configured, refreshAll],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      if (!configured) {
        const demo = loadDemoState();
        const result = registerDemoMember(demo, input);
        if (!result.user) {
          return { ok: false, error: result.error ?? "Gagal mendaftar." };
        }
        setUser(result.user);
        setMembersList(result.state.members);
        return { ok: true };
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        return { ok: false, error: json.error ?? "Pendaftaran gagal." };
      }
      await refreshAll();
      return { ok: true };
    },
    [configured, refreshAll],
  );

  const logout = useCallback(async () => {
    if (!configured) {
      const demo = loadDemoState();
      const next = { ...demo, activeUserId: null };
      saveDemoState(next);
      setUser(null);
      return;
    }

    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    await refreshAll();
  }, [configured, refreshAll]);

  const updateSelfProfile = useCallback(
    async (patch: Record<string, unknown>) => {
      if (!configured) {
        const demo = loadDemoState();
        const result = updateDemoSelfProfile(demo, patch);
        if (!result.user) {
          return { ok: false, error: result.error ?? "Gagal menyimpan profil." };
        }
        setUser(result.user);
        setMembersList(result.state.members);
        return { ok: true };
      }

      const res = await fetch("/api/members/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        return { ok: false, error: json.error ?? "Gagal memperbarui profil." };
      }
      await refreshAll();
      return { ok: true };
    },
    [configured, refreshAll],
  );

  const uploadProfileMedia = useCallback(
    async (file: File, kind: "avatar" | "bg") => {
      if (!configured) {
        try {
          const url = await fileToCompactDataUrl(file);
          return { ok: true, url };
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : "Gagal memproses gambar.",
          };
        }
      }

      const uploadFile = await prepareImageForUpload(file);
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("kind", kind);
      const res = await fetch("/api/members/upload-media", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.url) {
        return { ok: false, error: json.error ?? "Gagal mengunggah gambar." };
      }
      return { ok: true, url: json.url };
    },
    [configured],
  );

  const adminUpdateMember = useCallback(
    async (
      memberId: string,
      patch: Partial<MemberItem> & {
        accountRole?: AccountRole;
        cosmeticTags?: string[];
        accessTags?: AccessTag[];
      },
    ) => {
      if (!configured) {
        const demo = loadDemoState();
        const result = adminUpdateDemoMember(demo, memberId, patch);
        setMembersList(result.state.members);
        setUser(result.user);
        return { ok: true };
      }

      const res = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, ...patch }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        return { ok: false, error: json.error ?? "Gagal mengubah data anggota." };
      }
      await refreshAll();
      return { ok: true };
    },
    [configured, refreshAll],
  );

  const adminCreateMember = useCallback(
    async (input: AdminNewMemberInput) => {
      if (!configured) {
        const demo = loadDemoState();
        const suffix = Math.random().toString(36).slice(2, 7);
        const memberId = `member-${input.year}-${suffix}`;
        const newMember: MemberItem = {
          id: memberId,
          year: 2026,
          roleType: input.roleType,
          accountRole: input.accountRole,
          email: input.email.trim().toLowerCase(),
          name: input.name.trim(),
          faculty: input.faculty,
          major: input.major.trim(),
          quote: "Salam kenal dari anggota Ikasatu ITB.",
          bio: `Anggota ${input.faculty} angkatan 2026.`,
          photoUrl: null,
          bgColor: "#524352",
          bgImageUrl: "/images/hero-ikasatu.webp",
          profileUrl: null,
          instagram: null,
          lineId: null,
          cosmeticTags: input.cosmeticTags,
          accessTags: input.accessTags,
        };
        const nextAccounts = [
          ...demo.accounts,
          {
            id: `demo-user-${suffix}`,
            email: input.email.trim().toLowerCase(),
            password: input.password,
            role: input.accountRole,
            memberId,
          },
        ];
        const nextState = adminAddDemoMember(
          { ...demo, accounts: nextAccounts },
          newMember,
        );
        setMembersList(nextState.members);
        return { ok: true };
      }

      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "member", ...input }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        return { ok: false, error: json.error ?? "Gagal menambah anggota." };
      }
      await refreshAll();
      return { ok: true };
    },
    [configured, refreshAll],
  );

  const adminDeleteMember = useCallback(
    async (memberId: string) => {
      if (!configured) {
        const demo = loadDemoState();
        const nextState = adminDeleteDemoMember(demo, memberId);
        setMembersList(nextState.members);
        return { ok: true };
      }

      const res = await fetch(
        `/api/admin/members?memberId=${encodeURIComponent(memberId)}`,
        { method: "DELETE" },
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        return { ok: false, error: json.error ?? "Gagal menghapus anggota." };
      }
      await refreshAll();
      return { ok: true };
    },
    [configured, refreshAll],
  );

  const adminAddCosmeticTag = useCallback(
    async (label: string, tone: CosmeticTagTone) => {
      const slug = slugifyTagLabel(label);
      if (!slug) {
        return { ok: false, error: "Nama tag tidak valid." };
      }

      if (!configured) {
        const demo = loadDemoState();
        const nextState = adminAddDemoCosmeticTag(
          demo,
          slug,
          label.trim().toLowerCase(),
          tone,
        );
        setTagCatalog(nextState.tagCatalog);
        return { ok: true };
      }

      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "tag", label, tone }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        return { ok: false, error: json.error ?? "Gagal menambah tag." };
      }
      await refreshAll();
      return { ok: true };
    },
    [configured, refreshAll],
  );

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        user,
        membersList,
        tagCatalog,
        refreshAll,
        login,
        register,
        logout,
        updateSelfProfile,
        uploadProfileMedia,
        adminUpdateMember,
        adminCreateMember,
        adminDeleteMember,
        adminAddCosmeticTag,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }
  return ctx;
}
