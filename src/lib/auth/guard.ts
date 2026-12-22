import "server-only";

import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { clearSessionClock } from "./session-cookies";

export type AppRole = "owner" | "admin" | "staff" | "candidate";

export type Profile = {
  id: string;
  tenant_id: string;
  role: AppRole;
  full_name: string;
};

export async function getSession() {
  await connection();
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, tenant_id, role, full_name")
    .eq("id", user.id)
    .maybeSingle();
  const factors = await supabase.auth.mfa.listFactors();
  const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const verified = (factors.data?.totp ?? []).some((factor) => factor.status === "verified");
  return {
    supabase,
    user,
    profile: (profile as Profile | null) ?? null,
    verified,
    assurance: aal.data?.currentLevel ?? "aal1",
  };
}

export async function requireUser() {
  const session = await getSession();
  if (!session?.profile) redirect("/sign-in");
  if (session.profile.role === "candidate") {
    await session.supabase.auth.signOut();
    await clearSessionClock();
    redirect("/sign-in?error=candidate");
  }
  return { ...session, profile: session.profile };
}

export async function requireDesk() {
  return requireUser();
}

export function canWriteSetup(role: AppRole) {
  return role === "owner" || role === "admin";
}

type ReadySession = Omit<NonNullable<Awaited<ReturnType<typeof getSession>>>, "profile"> & { profile: Profile };

export async function requireApiUser(): Promise<
  { session: ReadySession; response: null } | { session: null; response: Response }
> {
  const session = await getSession();
  if (!session?.profile) {
    return { session: null, response: Response.json({ ok: false, message: "Sign in first." }, { status: 401 }) };
  }
  if (session.profile.role === "candidate") {
    return { session: null, response: Response.json({ ok: false, message: "Candidates use the link they were sent." }, { status: 403 }) };
  }
  return { session: { ...session, profile: session.profile }, response: null };
}
