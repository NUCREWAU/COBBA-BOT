import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safePortalNext } from "@/lib/hire/demo-flag";
import { clearSessionClock } from "./session-cookies";

export const CANDIDATE_PORTAL_BLOCK = "/sign-in?error=candidate";

/** Portal sign-in is for COBBA BOT admins and clients. Candidates are signed out. */
export async function landingAfterSignIn(next?: string | null) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (profile?.role === "candidate") {
        await supabase.auth.signOut();
        await clearSessionClock();
        return CANDIDATE_PORTAL_BLOCK;
      }
    }
  }
  return safePortalNext(next);
}

export function portalConfirmUrl(origin: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent("/portal/setup")}`;
}
