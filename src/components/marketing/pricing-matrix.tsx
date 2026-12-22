import Link from "next/link";
import { PricingExclusions } from "@/components/marketing/pricing-exclusions";
import { PLAN_ORDER, PLAN_TIERS, signupOffer } from "@/lib/hire/plans";

export function PricingMatrix({ waitlist = true }: { waitlist?: boolean }) {
  return (
    <div className="price-matrix">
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
                  <li key={point.label}>
                    <b>{point.label}:</b> {point.text}
                  </li>
                ))}
              </ul>
              {waitlist ? <Link className="price-card-cta" href="/waitlist">Join the waitlist</Link> : null}
            </article>
          );
        })}
      </div>
      <PricingExclusions />
    </div>
  );
}
