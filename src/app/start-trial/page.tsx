import type { Metadata } from "next";
import { Suspense } from "react";
import { LeadForm } from "@/components/marketing/lead-form";
import { MarketingShell } from "@/components/marketing/site-chrome";

export const metadata: Metadata = {
  title: "Start a 7-day trial | Cobba Bot",
  description: "Start a 7-day Cobba Bot trial. Card needed later, no charge until day 8. Your details stay in Australia.",
};

export default function StartTrialPage() {
  return (
    <MarketingShell>
      <main className="m-wrap" style={{ paddingTop: 48, paddingBottom: 96 }}>
        <p className="m-kicker">7-day trial</p>
        <h1 className="m-h2">
          Start on the <span className="m-accent">next</span> mobe
        </h1>
        <p className="m-lede">
          Bronze $1,490, Silver $2,990, Gold $4,990 a month. Leave your details and Cobba Bot keeps them in Sydney.
        </p>
        <Suspense fallback={<p>Loading the form…</p>}>
          <LeadForm kind="trial" />
        </Suspense>
      </main>
    </MarketingShell>
  );
}
