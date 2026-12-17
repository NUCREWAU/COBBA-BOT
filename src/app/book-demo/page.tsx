import type { Metadata } from "next";
import { Suspense } from "react";
import { LeadForm } from "@/components/marketing/lead-form";
import { MarketingShell } from "@/components/marketing/site-chrome";

export const metadata: Metadata = {
  title: "Book a demo | Cobba Bot",
  description: "Book a Cobba Bot demo and see a mobilisation run from the first form to the Mobe Pack.",
};

export default function BookDemoPage() {
  return (
    <MarketingShell>
      <main className="m-wrap" style={{ paddingTop: 48, paddingBottom: 96 }}>
        <p className="m-kicker">Book a demo</p>
        <h1 className="m-h2">
          See a mobe run <span className="m-accent">itself</span>
        </h1>
        <p className="m-lede">
          Tell us how many mobilisations you run. A person will come back with a time.
        </p>
        <Suspense fallback={<p>Loading the form…</p>}>
          <LeadForm kind="demo" />
        </Suspense>
      </main>
    </MarketingShell>
  );
}
