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
        Card payments are not connected. Bronze is $1,490, Silver is $2,990 and Gold is $4,990 a month, with a 7-day trial once payments are switched on.
        Turning payments on uses a provider outside Australia.
      </p>
      <p>Current status: {status}{subscription.data?.plan ? ` · ${subscription.data.plan}` : ""}</p>
      {params.notice === "started" ? <p className="form-note">The trial checkout returned. Refresh if the status has not updated yet.</p> : null}
      {params.notice === "cancelled" ? <p className="form-note">The checkout was cancelled. No charge was made.</p> : null}
      <ActionForm action={startCheckout} submit="Continue to checkout">
        <label htmlFor="plan">Plan</label>
        <select id="plan" name="plan" defaultValue="silver">
          <option value="bronze">Bronze · $1,490</option>
          <option value="silver">Silver · $2,990</option>
          <option value="gold">Gold · $4,990</option>
        </select>
      </ActionForm>
    </section>
  );
}
