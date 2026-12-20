import { Suspense } from "react";
import Link from "next/link";
import { LogoLockup } from "@/components/brand/logo";
import { ComingSoonStage } from "@/components/marketing/coming-soon-stage";
import { ComingSoonVideo } from "@/components/marketing/coming-soon-video";
import { NucrewSignature } from "@/components/marketing/nucrew-signature";
import { WaitlistForm } from "@/components/marketing/waitlist-form";
import { copyrightYear, site } from "@/lib/site";

const CAPABILITIES = [
  "Driver's licence",
  "Work rights (VEVO)",
  "Headshots",
  "Reference checks",
  "Custom forms",
  "E-signatures",
  "Medical bookings",
  "Built-in SMS & email",
  "White-label software",
] as const;

export function ComingSoonPage() {
  return (
    <div className="coming-soon">
      <ComingSoonStage />
      <header className="coming-soon-top">
        <LogoLockup size={40} />
        <div className="coming-soon-actions">
          <p className="coming-soon-status">
            <span className="coming-soon-beacon" />
            COMING SOON · 24/7 · 365
          </p>
          <Link className="coming-soon-login" href="/sign-in">LOG IN</Link>
        </div>
      </header>
      <main className="coming-soon-main">
        <div className="coming-soon-copyblock">
          <h1>
            <span>Workforce</span>
            <span>management.</span>
            <em>On autopilot.</em>
          </h1>
          <p className="coming-soon-copy">
            Cobba Bot chases, checks and files every onboarding document, books medicals and sends the Mobe Pack. 24/7, 365 days of the year. It never sleeps.
          </p>
          <Suspense fallback={<div className="m-email coming-soon-fallback" />}>
            <WaitlistForm compact hideStorage />
          </Suspense>
          <p className="coming-soon-fine">
            Founding customers get first access and launch pricing.
            {" · "}
            <Link href="/privacy">Privacy</Link>
          </p>
        </div>
        <ComingSoonVideo />
      </main>
      <section className="coming-soon-capabilities" aria-label="What Cobba Bot handles">
        <ul>
          {CAPABILITIES.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      </section>
      <footer className="coming-soon-foot">
        <p>© {copyrightYear} Cobba Bot · ABN {site.abn}</p>
        <NucrewSignature />
        <nav aria-label="Coming soon links">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </nav>
      </footer>
    </div>
  );
}
