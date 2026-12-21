import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "@/components/marketing/calculator";
import { LegalPage } from "@/components/marketing/legal-page";
import { redirectMarketingWhenComingSoon } from "@/lib/coming-soon";
import { PLAN_GUARANTEE, PLAN_ORDER, PLAN_TIERS, signupOffer } from "@/lib/hire/plans";

export const metadata: Metadata = { title: "Pricing | Cobba Bot", description: "Bronze, Silver and Gold mobilisation plans, and what the stack replaces." };

const STACK = [
  ["Native PDF e-signing and audit trails", "E-sign tools", "$180+/mo"],
  ["Onboarding and intake forms", "Form builders", "$120+/mo"],
  ["Reference checking", "Reference tools", "$450+/mo"],
  ["Client and mobilisation portal", "Portal tools", "$250+/mo"],
  ["Live compliance tracker", "Spreadsheets", "$200+/mo"],
  ["Workflow automation", "Automation tools", "$180+/mo"],
  ["SMS and email chasing", "Separate message tools", "$220+/mo"],
  ["Mobe Pack bundling", "Manual admin", "$900+/mo"],
  ["Sydney data residency", "Offshore stacks", "Included"],
];

export default function PricingPage() {
  redirectMarketingWhenComingSoon();
  return (
    <LegalPage kicker="Pricing" title="About a sixth of one employee.">
      <p className="pricing-guarantee">{PLAN_GUARANTEE}</p>
      <div className="pricing-cards">
        {PLAN_ORDER.map((tier) => {
          const offer = signupOffer(tier);
          const plan = PLAN_TIERS[tier];
          return (
            <article key={tier} className={`pricing-card ${tier}${offer.popular ? " hot" : ""}`}>
              <div className="pricing-card-top">
                <p>{plan.label}</p>
                {offer.popular ? <em>Most Popular</em> : null}
              </div>
              <s>{offer.standardLabel}</s>
              <strong>{offer.billedLabel}</strong>
              <span>{offer.saveLabel}</span>
              {plan.lead ? <b className="pricing-lead">{plan.lead}</b> : null}
              <ul>{plan.features.map((line) => <li key={line}>{line}</li>)}</ul>
            </article>
          );
        })}
      </div>
      <p>Sign up today and Bronze is AUD $1,500, Silver is AUD $3,000, and Gold is AUD $5,500 a month, plus GST. Bronze includes 100 SMS / month. Silver includes 500 SMS / month. Gold includes unlimited SMS. Bronze or Silver top-up and overage is billed at cost, AUD $0.08 + GST per SMS. <Link href="/waitlist">Join the waitlist</Link>.</p>
      <Calculator />
      <h2>What it replaces</h2>
      <table className="stack">
        <thead><tr><th>Cobba Bot</th><th>Replaces</th><th>Typical cost</th></tr></thead>
        <tbody>
          {STACK.map(([item, replaces, cost]) => (
            <tr key={item}><td>{item}</td><td>{replaces}</td><td>{cost}</td></tr>
          ))}
        </tbody>
      </table>
    </LegalPage>
  );
}
