import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { sendMail } from "@/lib/integrations/mail";

export async function queueEmail(
  supabase: SupabaseClient,
  input: { tenantId: string; recipient: string; subject: string; body: string; fromName?: string },
) {
  const inserted = await supabase
    .from("outbox")
    .insert({
      tenant_id: input.tenantId,
      channel: "email",
      recipient: input.recipient,
      subject: input.subject,
      body: input.body,
      status: "queued",
    })
    .select("id")
    .single();
  if (inserted.error || !inserted.data) return { queued: false, sent: false };
  const result = await sendMail({ to: input.recipient, subject: input.subject, text: input.body, fromName: input.fromName });
  if (result.sent) {
    await supabase.from("outbox").update({ status: "sent" }).eq("id", inserted.data.id);
  }
  return { queued: true, sent: result.sent };
}
