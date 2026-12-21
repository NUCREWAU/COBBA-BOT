import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Service-role client for Hire writes. Throws if storage is not connected. */
export function createAdmin() {
  const db = createAdminClient();
  if (!db) throw new Error("Storage isn't connected yet.");
  return db;
}

/** True only when the Hire schema is present. Never treat the live mobilisation tables as Hire data. */
export async function hireSchemaReady() {
  const db = createAdminClient();
  if (!db) return false;
  const { error } = await db.from("customers").select("id").limit(1);
  return !error;
}
