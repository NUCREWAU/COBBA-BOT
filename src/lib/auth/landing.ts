import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safePortalNext } from "@/lib/hire/demo-flag";

/** Non-candidate sign-in lands on the customer portal. Candidates stay on the Onboard desk. */
export async function landingAfterSignIn(next?: string | null) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (profile?.role === "candidate") return "/app";
    }
  }
  return safePortalNext(next);
}

export function portalConfirmUrl(origin: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent("/portal/setup")}`;
}
