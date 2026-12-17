import "server-only";

import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "./config";

export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!isSupabaseConfigured() || !key || key.includes("your-service")) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
