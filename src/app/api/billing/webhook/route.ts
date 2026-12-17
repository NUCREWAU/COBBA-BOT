import { readStripeEvent } from "@/lib/integrations/billing";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const raw = await request.text();
  const event = readStripeEvent(raw, request.headers.get("stripe-signature"));
  if (!event) return Response.json({ ok: false }, { status: 400 });
  if (event.type !== "checkout.session.completed") return Response.json({ ok: true });
  const object = event.data?.object;
  const tenantId = object?.metadata?.tenant_id || object?.client_reference_id;
  const plan = object?.metadata?.plan;
  if (!tenantId || (plan !== "bronze" && plan !== "silver" && plan !== "gold")) {
    return Response.json({ ok: false }, { status: 400 });
  }
  const admin = createAdminClient();
  if (!admin) return Response.json({ ok: false }, { status: 503 });
  const trialEnds = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await admin
    .from("subscriptions")
    .update({
      plan,
      status: "trialing",
      stripe_customer_id: typeof object?.customer === "string" ? object.customer : null,
      stripe_subscription_id: typeof object?.subscription === "string" ? object.subscription : null,
      trial_ends_at: trialEnds,
      updated_at: new Date().toISOString(),
    })
    .eq("tenant_id", tenantId);
  if (error) return Response.json({ ok: false }, { status: 500 });
  return Response.json({ ok: true });
}
