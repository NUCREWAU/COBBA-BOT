import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "./config";

export const STORAGE_MESSAGE = "Storage isn't connected yet.";

let testAdmin: SupabaseClient | null = null;

export function setAdminClientForTests(client: SupabaseClient | null) {
  testAdmin = client;
}

export function createAdminClient() {
  if (testAdmin) return testAdmin;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!isSupabaseConfigured() || !key || key.includes("your-service")) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
