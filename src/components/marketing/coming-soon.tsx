import { Suspense } from "react";
import Link from "next/link";
import { LogoLockup } from "@/components/brand/logo";
import { ComingSoonOrbit } from "@/components/marketing/coming-soon-orbit";
import { ComingSoonStage } from "@/components/marketing/coming-soon-stage";
import { NucrewSignature } from "@/components/marketing/nucrew-signature";
import { WaitlistForm } from "@/components/marketing/waitlist-form";
import { copyrightYear, site } from "@/lib/site";

export function ComingSoonPage() {
  return (
    <div className="coming-soon">
      <ComingSoonStage />
      <header className="coming-soon-top">
        <LogoLockup size={42} />
        <p className="coming-soon-status">
          <span className="coming-soon-beacon" />
          COMING SOON · 24/7 · 365
        </p>
      </header>
      <main className="coming-soon-main">
        <div className="coming-soon-copyblock">
          <h1>
            <span className="coming-soon-line">Workforce Management</span>
            <span>on Autopilot</span>
          </h1>
          <p className="coming-soon-lede">Join the waitlist</p>
          <p className="coming-soon-copy">Enter your email to speak with our team about signing up</p>
          <Suspense fallback={<div className="m-email coming-soon-fallback" />}>
            <WaitlistForm compact note />
          </Suspense>
          <p className="coming-soon-note">24/7, 365 days of the year. It never sleeps.</p>
        </div>
        <ComingSoonOrbit />
      </main>
      <footer className="coming-soon-foot">
        <div className="coming-soon-foot-left">
          <p>© {copyrightYear} Cobba Bot · ABN {site.abn}</p>
          <Link className="coming-soon-staff" href="/sign-in">Staff</Link>
        </div>
        <NucrewSignature />
      </footer>
    </div>
  );
}
