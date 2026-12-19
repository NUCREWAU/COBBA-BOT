import { createClient } from "@supabase/supabase-js";
import { waitlistSchema } from "@/lib/leads/waitlist";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: true });
  }

  const parsed = waitlistSchema.safeParse(body);
  if (!parsed.success || !isSupabaseConfigured()) {
    return Response.json({ ok: true });
  }

  const lead = parsed.data;
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const saved = await supabase.rpc("submit_waitlist", {
    p_email: lead.email,
    p_full_name: lead.fullName || null,
    p_company: lead.company || null,
  });

  if (saved.error) {
    await supabase.rpc("submit_lead", {
      p_kind: "demo",
      p_full_name: lead.fullName || "Waitlist",
      p_email: lead.email,
      p_company: lead.company || "Waitlist",
      p_phone: null,
      p_mobes: null,
      p_plan: null,
      p_note: "Waitlist",
    });
  }

  return Response.json({ ok: true });
}
