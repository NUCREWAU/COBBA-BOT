import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "@/components/marketing/calculator";
import { LegalPage } from "@/components/marketing/legal-page";
import { redirectMarketingWhenComingSoon } from "@/lib/coming-soon";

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
      <p>Bronze AUD $1,500, Silver AUD $3,000, Gold AUD $5,500 a month, plus GST. Every plan includes portal access, a dedicated AI agent for your business, native e-signing and full forms access, a dedicated branded mobile number, full access to the Powered by NUCREW workforce management support team, zero markup on labour hire and payroll-managed services, and no sign-over period. Bronze includes 500 SMS/month and standard support. Silver includes 1,500 SMS/month and standard support with faster response times. Gold includes unlimited SMS, multi-site brand workspaces, custom compliance templates, priority onboarding and dedicated rollout, and enterprise support. <Link href="/waitlist">Join the waitlist</Link>.</p>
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
