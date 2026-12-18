import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/lib/auth/guard";
import type { AssistantCard } from "./types";

export async function loadAssistantHistory(supabase: SupabaseClient, profile: Profile) {
  const thread = await supabase
    .from("assistant_threads")
    .select("id")
    .eq("tenant_id", profile.tenant_id)
    .eq("user_id", profile.id)
    .maybeSingle();
  if (thread.error || !thread.data) return [];
  const messages = await supabase
    .from("assistant_messages")
    .select("id, role, body, cards, created_at")
    .eq("thread_id", thread.data.id)
    .order("created_at", { ascending: true })
    .limit(40);
  if (messages.error) return [];
  return (messages.data ?? []).map((row) => ({
    id: row.id as string,
    role: row.role === "user" ? "user" as const : "assistant" as const,
    body: String(row.body ?? ""),
    cards: Array.isArray(row.cards) ? row.cards as AssistantCard[] : [],
  }));
}

export async function saveAssistantTurn(
  supabase: SupabaseClient,
  profile: Profile,
  turn: { role: "user" | "assistant"; body: string; cards?: AssistantCard[] },
) {
  const existing = await supabase
    .from("assistant_threads")
    .select("id")
    .eq("tenant_id", profile.tenant_id)
    .eq("user_id", profile.id)
    .maybeSingle();
  let threadId = existing.data?.id as string | undefined;
  if (!threadId) {
    const created = await supabase
      .from("assistant_threads")
      .insert({ tenant_id: profile.tenant_id, user_id: profile.id })
      .select("id")
      .maybeSingle();
    threadId = created.data?.id as string | undefined;
  }
  if (!threadId) return;
  await supabase.from("assistant_messages").insert({
    tenant_id: profile.tenant_id,
    user_id: profile.id,
    thread_id: threadId,
    role: turn.role,
    body: turn.body.slice(0, 4000),
    cards: turn.cards ?? [],
  });
  await supabase.from("assistant_threads").update({ updated_at: new Date().toISOString() }).eq("id", threadId);
}
