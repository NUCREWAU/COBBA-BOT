import type { Metadata } from "next";
import { connection } from "next/server";
import { ActionForm } from "@/components/app/action-form";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { startCheckout } from "@/lib/platform/actions";

export const metadata: Metadata = { title: "Billing | Cobba Bot" };
export const instant = false;

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return <p className="empty-state">This page is for an owner or admin.</p>;
  const subscription = await session.supabase
    .from("subscriptions")
    .select("plan, status, trial_ends_at")
    .eq("tenant_id", session.profile.tenant_id)
    .maybeSingle();
  const status = subscription.data?.status ?? "none";
  return (
    <section>
      <p className="sheet-kicker">Billing</p>
      <h1 className="desk-title">Plans</h1>
      <p className="empty-state">
        Card payments are not connected. Bronze is $1,500, Silver is $3,000 and Gold is $5,500 per 4 weeks + GST.
        Turning payments on uses a provider outside Australia.
      </p>
      <p>Current status: {status}{subscription.data?.plan ? ` · ${subscription.data.plan}` : ""}</p>
      {params.notice === "started" ? <p className="form-note">Checkout returned. Refresh if the status has not updated yet.</p> : null}
      {params.notice === "cancelled" ? <p className="form-note">The checkout was cancelled. No charge was made.</p> : null}
      <ActionForm action={startCheckout} submit="Continue to checkout">
        <label htmlFor="plan">Plan</label>
        <select id="plan" name="plan" defaultValue="silver">
          <option value="bronze">Bronze · $1,500 per 4 weeks + GST</option>
          <option value="silver">Silver · $3,000 per 4 weeks + GST</option>
          <option value="gold">Gold · $5,500 per 4 weeks + GST</option>
        </select>
      </ActionForm>
    </section>
  );
}
