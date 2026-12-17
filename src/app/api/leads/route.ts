import { createClient } from "@supabase/supabase-js";
import { leadSchema } from "@/lib/leads/schema";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return Response.json(
      { ok: false, message: "The enquiry list is not connected yet." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, message: "That form could not be read." }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form and try again." },
      { status: 400 },
    );
  }

  const lead = parsed.data;
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { error } = await supabase.rpc("submit_lead", {
    p_kind: lead.kind,
    p_full_name: lead.fullName,
    p_email: lead.email,
    p_company: lead.company,
    p_phone: lead.phone || null,
    p_mobes: lead.mobes ?? null,
    p_plan: lead.plan ?? null,
    p_note: lead.note || null,
  });

  if (error) {
    const limited = error.message.toLowerCase().includes("rate limited");
    return Response.json(
      {
        ok: false,
        message: limited
          ? "That email was just sent through. Try again in an hour."
          : "The enquiry could not be saved. Try again shortly.",
      },
      { status: limited ? 429 : 500 },
    );
  }

  return Response.json({ ok: true, emailed: false });
}
