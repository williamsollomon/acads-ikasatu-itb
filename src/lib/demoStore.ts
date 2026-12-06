import {
  getProgramOptionsForFaculty,
  type FacultyCode,
} from "@/data/faculties";
import { members as SEED_MEMBERS, type MemberItem } from "@/data/members";
import {
  buildInitialAccessTagsForMember,
  DEFAULT_COSMETIC_TAGS,
  sanitizeSelfProfilePatch,
  syncOwnFacultyAccessTags,
  type AccessTag,
  type AccountRole,
  type AuthUser,
  type CosmeticTagItem,
  type CosmeticTagTone,
} from "@/lib/auth";

export const DEMO_INVITE_CODE = "IKASATU-DEMO";

export interface DemoAccountRecord {
  id: string;
  email: string;
  password: string;
  role: AccountRole;
  memberId: string;
}

export interface DemoState {
  accounts: DemoAccountRecord[];
  members: MemberItem[];
  tagCatalog: CosmeticTagItem[];
  activeUserId: string | null;
}

const DEMO_STORAGE_KEY = "acads_ikasatu_demo_auth_v3";

export const DEMO_DEFAULT_ACCOUNTS: readonly DemoAccountRecord[] = [
  {
    id: "demo-admin-1",
    email: "admin@ikasatu.demo",
    password: "admin123",
    role: "admin",
    memberId: "contoh-pj-2026-2",
  },
  {
    id: "demo-anggota-1",
    email: "anggota@ikasatu.demo",
    password: "anggota123",
    role: "anggota",
    memberId: "contoh-pj-2026-1",
  },
] as const;

export function createInitialDemoState(): DemoState {
  return {
    accounts: DEMO_DEFAULT_ACCOUNTS.map((a) => ({ ...a })),
    members: SEED_MEMBERS.map((m) => ({
      ...m,
      cosmeticTags: [...(m.cosmeticTags ?? [])],
      accessTags: (m.accessTags ?? []).map((t) => ({ ...t })),
    })),
    tagCatalog: DEFAULT_COSMETIC_TAGS.map((t) => ({ ...t })),
    activeUserId: null,
  };
}

export function loadDemoState(): DemoState {
  if (typeof window === "undefined") {
    return createInitialDemoState();
  }

  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return createInitialDemoState();
    const parsed = JSON.parse(raw) as Partial<DemoState>;

    if (
      !parsed ||
      !Array.isArray(parsed.accounts) ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.tagCatalog)
    ) {
      return createInitialDemoState();
    }

    return {
      accounts: parsed.accounts,
      members: parsed.members,
      tagCatalog:
        parsed.tagCatalog.length > 0
          ? parsed.tagCatalog
          : DEFAULT_COSMETIC_TAGS.map((t) => ({ ...t })),
      activeUserId: typeof parsed.activeUserId === "string" ? parsed.activeUserId : null,
    };
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state: DemoState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan kuota storage penuh
  }
}

export function resolveDemoAuthUser(state: DemoState): AuthUser | null {
  if (!state.activeUserId) return null;
  const account = state.accounts.find((a) => a.id === state.activeUserId);
  if (!account) return null;
  const member = state.members.find((m) => m.id === account.memberId);

  return {
    id: account.id,
    email: account.email,
    role: account.role,
    memberId: account.memberId,
    name: member?.name ?? account.email,
    cosmeticTags: [...(member?.cosmeticTags ?? [])],
    accessTags: (member?.accessTags ?? []).map((t) => ({ ...t })),
  };
}

export function loginDemoAccount(
  state: DemoState,
  email: string,
  password: string,
  expectedRole?: AccountRole,
): { state: DemoState; user: AuthUser | null; error?: string } {
  const cleanEmail = email.trim().toLowerCase();
  const account = state.accounts.find((a) => a.email.toLowerCase() === cleanEmail);

  if (!account || account.password !== password) {
    return {
      state,
      user: null,
      error: "Email atau kata sandi demo tidak cocok.",
    };
  }

  if (expectedRole === "admin" && account.role !== "admin") {
    return {
      state,
      user: null,
      error:
        "Akun ini tidak memiliki akses Admin. Silakan masuk lewat opsi Anggota Ikasatu ITB.",
    };
  }

  const nextState: DemoState = {
    ...state,
    activeUserId: account.id,
  };
  saveDemoState(nextState);
  return {
    state: nextState,
    user: resolveDemoAuthUser(nextState),
  };
}

export function registerDemoMember(
  state: DemoState,
  input: {
    inviteCode: string;
    name: string;
    year: number;
    faculty: FacultyCode;
    major: string;
    email: string;
    password: string;
  },
): { state: DemoState; user: AuthUser | null; error?: string } {
  if (input.inviteCode.trim() !== DEMO_INVITE_CODE) {
    return {
      state,
      user: null,
      error: `Kode undangan simulasi tidak valid (gunakan "${DEMO_INVITE_CODE}").`,
    };
  }

  const cleanEmail = input.email.trim().toLowerCase();
  if (!cleanEmail || !input.password || input.password.length < 6) {
    return {
      state,
      user: null,
      error: "Email valid dan kata sandi minimal 6 karakter wajib diisi.",
    };
  }

  if (state.accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
    return {
      state,
      user: null,
      error: "Email sudah terdaftar pada simulasi lokal.",
    };
  }

  const resolvedYear = 2026;
  const suffix = Math.random().toString(36).slice(2, 7);
  const memberId = `member-${resolvedYear}-${suffix}`;
  const userId = `demo-user-${suffix}`;

  const newMember: MemberItem = {
    id: memberId,
    year: resolvedYear,
    roleType: "anggota",
    accountRole: "anggota",
    email: cleanEmail,
    name: input.name.trim(),
    faculty: input.faculty,
    major: input.major.trim() || "Belum diisi",
    quote: "Salam kenal dari anggota Ikasatu ITB.",
    bio: `Anggota ${input.faculty} angkatan ${resolvedYear}. Edit profil dan background ini melalui menu Profil.`,
    photoUrl: null,
    bgColor: "#524352",
    bgImageUrl: "/images/hero-ikasatu.webp",
    profileUrl: null,
    instagram: null,
    lineId: null,
    cosmeticTags: [],
    accessTags: buildInitialAccessTagsForMember(input.faculty, input.major),
  };

  const newAccount: DemoAccountRecord = {
    id: userId,
    email: cleanEmail,
    password: input.password,
    role: "anggota",
    memberId,
  };

  const nextState: DemoState = {
    ...state,
    accounts: [...state.accounts, newAccount],
    members: [newMember, ...state.members],
    activeUserId: userId,
  };
  saveDemoState(nextState);
  return {
    state: nextState,
    user: resolveDemoAuthUser(nextState),
  };
}

export function updateDemoSelfProfile(
  state: DemoState,
  rawPatch: Record<string, unknown>,
): { state: DemoState; user: AuthUser | null; error?: string } {
  const currentUser = resolveDemoAuthUser(state);
  if (!currentUser) {
    return { state, user: null, error: "Belum masuk akun." };
  }

  const currentMember = state.members.find((m) => m.id === currentUser.memberId);
  const allowedMajors = currentMember
    ? getProgramOptionsForFaculty(currentMember.faculty)
    : undefined;

  const allowedSlugs = state.tagCatalog.map((t) => t.slug);
  const patch = sanitizeSelfProfilePatch(rawPatch, allowedSlugs, allowedMajors);

  const nextMembers = state.members.map((member) => {
    if (member.id !== currentUser.memberId) return member;
    const previousFaculty = member.faculty;
    const targetFaculty = patch.faculty ?? previousFaculty;
    const facultyChanged = targetFaculty !== previousFaculty;
    const nextMajor =
      patch.major ??
      (facultyChanged
        ? getProgramOptionsForFaculty(targetFaculty)[0] ?? member.major
        : member.major);
    const nextAccessTags =
      patch.faculty !== undefined || patch.major !== undefined
        ? syncOwnFacultyAccessTags(
            member.accessTags,
            previousFaculty,
            targetFaculty,
            nextMajor,
          )
        : member.accessTags;

    return {
      ...member,
      ...patch,
      faculty: targetFaculty,
      major: nextMajor,
      accessTags: nextAccessTags,
      profileLabel:
        patch.profileLabel !== undefined
          ? patch.profileLabel ?? undefined
          : member.profileLabel,
    };
  });

  const nextState: DemoState = { ...state, members: nextMembers };
  saveDemoState(nextState);
  return { state: nextState, user: resolveDemoAuthUser(nextState) };
}

export function adminUpdateDemoMember(
  state: DemoState,
  memberId: string,
  patch: Partial<MemberItem> & {
    accountRole?: AccountRole;
    accessTags?: AccessTag[];
    cosmeticTags?: string[];
  },
): { state: DemoState; user: AuthUser | null } {
  const nextMembers = state.members.map((member) =>
    member.id === memberId ? { ...member, ...patch } : member,
  );
  const nextAccounts = patch.accountRole
    ? state.accounts.map((acc) =>
        acc.memberId === memberId ? { ...acc, role: patch.accountRole! } : acc,
      )
    : state.accounts;

  const nextState: DemoState = {
    ...state,
    members: nextMembers,
    accounts: nextAccounts,
  };
  saveDemoState(nextState);
  return { state: nextState, user: resolveDemoAuthUser(nextState) };
}

export function adminAddDemoMember(
  state: DemoState,
  member: MemberItem,
): DemoState {
  const nextState: DemoState = {
    ...state,
    members: [member, ...state.members],
  };
  saveDemoState(nextState);
  return nextState;
}

export function adminDeleteDemoMember(
  state: DemoState,
  memberId: string,
): DemoState {
  const nextState: DemoState = {
    ...state,
    members: state.members.filter((m) => m.id !== memberId),
  };
  saveDemoState(nextState);
  return nextState;
}

export function adminAddDemoCosmeticTag(
  state: DemoState,
  slug: string,
  label: string,
  tone: CosmeticTagTone,
): DemoState {
  if (state.tagCatalog.some((t) => t.slug === slug)) return state;
  const nextState: DemoState = {
    ...state,
    tagCatalog: [...state.tagCatalog, { slug, label, tone }],
  };
  saveDemoState(nextState);
  return nextState;
}
