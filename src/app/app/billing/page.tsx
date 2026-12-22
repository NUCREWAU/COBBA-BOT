import type { Metadata } from "next";
import { connection } from "next/server";
import { ActionForm } from "@/components/app/action-form";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { PLAN_ORDER, PLAN_TIERS, signupOffer } from "@/lib/hire/plans";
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
    <section className="billing-plans">
      <p className="sheet-kicker">Billing</p>
      <h1 className="desk-title">Pricing & Package Matrix</h1>
      <p className="empty-state">
        Card payments are not connected. All prices AUD + GST, per 4 weeks. Bronze and Silver include Cobba Hire and Cobba Onboard. Gold also includes Cobba Pay.
        Turning payments on uses a provider outside Australia.
      </p>
      <p>Current status: {status}{subscription.data?.plan ? ` · ${subscription.data.plan}` : ""}</p>
      {params.notice === "started" ? <p className="form-note">Checkout returned. Refresh if the status has not updated yet.</p> : null}
      {params.notice === "cancelled" ? <p className="form-note">The checkout was cancelled. No charge was made.</p> : null}
      <div className="price-matrix desk-matrix">
        <div className="price-matrix-grid">
          {PLAN_ORDER.map((tier) => {
            const plan = PLAN_TIERS[tier];
            const offer = signupOffer(tier);
            return (
              <article key={tier} className={`price-card ${tier}`}>
                <div className="price-card-top">
                  <h3>{plan.label}</h3>
                  {offer.badge ? <em>{offer.badge}</em> : null}
                </div>
                <p className="price-card-amount">
                  <strong>${offer.billed.toLocaleString("en-AU")}</strong>
                  <span>/ 4 wks</span>
                </p>
                <p className="price-card-sub">{plan.subtitle}</p>
                <ul>
                  {plan.points.map((point) => (
                    <li key={point.label}><b>{point.label}:</b> {point.text}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
      <ActionForm action={startCheckout} submit="Continue to checkout">
        <label htmlFor="plan">Plan</label>
        <select id="plan" name="plan" defaultValue="silver">
          <option value="bronze">Bronze · $1,500 / 4 wks · AUD + GST · Hire & Onboard</option>
          <option value="silver">Silver · $3,000 / 4 wks · AUD + GST · Hire & Onboard · MOST POPULAR</option>
          <option value="gold">Gold · $5,500 / 4 wks · AUD + GST · FULL PLATFORM</option>
        </select>
      </ActionForm>
    </section>
  );
}
