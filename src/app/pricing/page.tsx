import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "@/components/marketing/calculator";
import { LegalPage } from "@/components/marketing/legal-page";
import { redirectMarketingWhenComingSoon } from "@/lib/coming-soon";
import { PricingMatrix } from "@/components/marketing/pricing-matrix";
import { PLAN_GUARANTEE } from "@/lib/hire/plans";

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
    <LegalPage kicker="Pricing & Package Matrix" title="What’s included vs what’s not." className="pricing-page">
      <p className="pricing-guarantee">{PLAN_GUARANTEE}</p>
      <PricingMatrix />
      <p className="pricing-wait">Bronze is $1,500, Silver is $3,000 and Gold is $5,500 / 4 wks, AUD + GST. <Link href="/waitlist">Join the waitlist</Link>.</p>
      <div className="pricing-rest">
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
      </div>
    </LegalPage>
  );
}
