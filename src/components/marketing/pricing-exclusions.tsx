import { PLAN_EXCLUSION_BAR } from "@/lib/hire/plans";

export function PricingExclusions() {
  return (
    <aside className="pricing-exclusions" aria-label="Not included in any plan">
      <h2>Not included in any plan — client-paid / excluded</h2>
      <p>{PLAN_EXCLUSION_BAR}</p>
    </aside>
  );
}
