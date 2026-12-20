import type { Metadata } from "next";
import { Suspense } from "react";
import { MarketingShell } from "@/components/marketing/site-chrome";
import { WaitlistForm } from "@/components/marketing/waitlist-form";
import { redirectMarketingWhenComingSoon } from "@/lib/coming-soon";

export const metadata: Metadata = {
  title: "Join the waitlist | Cobba Bot",
  description: "Enter your email to speak with our team about signing up for Cobba Bot.",
};

export default function WaitlistPage() {
  redirectMarketingWhenComingSoon();
  return (
    <MarketingShell>
      <main className="m-wrap waitlist-page">
        <p className="m-kicker">Waitlist</p>
        <h1 className="m-h2">Join the waitlist</h1>
        <p className="m-lede">Enter your email to speak with our team about signing up.</p>
        <Suspense fallback={<p>Loading the form…</p>}>
          <WaitlistForm />
        </Suspense>
      </main>
    </MarketingShell>
  );
}
