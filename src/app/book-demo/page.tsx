import type { Metadata } from "next";
import { Suspense } from "react";
import { LeadForm } from "@/components/marketing/lead-form";
import { MarketingShell } from "@/components/marketing/site-chrome";
import { redirectMarketingWhenComingSoon } from "@/lib/coming-soon";

export const metadata: Metadata = {
  title: "Book a demo | Cobba Bot",
  description: "Book a Cobba Bot demo. Onboarding on autopilot, from offer to mobilised.",
};

export default function BookDemoPage() {
  redirectMarketingWhenComingSoon();
  return (
    <MarketingShell>
      <main className="m-wrap" style={{ paddingTop: 48, paddingBottom: 96 }}>
        <p className="m-kicker">Book a demo</p>
        <h1 className="m-h2">
          Onboarding on <span className="m-accent">autopilot</span>
        </h1>
        <p className="m-lede">
          From offer to mobilised. Tell us how many onboardings you run. A person will come back with a time.
        </p>
        <Suspense fallback={<p>Loading the form…</p>}>
          <LeadForm kind="demo" />
        </Suspense>
      </main>
    </MarketingShell>
  );
}
