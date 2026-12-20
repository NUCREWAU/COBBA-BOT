import { Suspense } from "react";
import Link from "next/link";
import { LogoLockup } from "@/components/brand/logo";
import { NucrewSignature } from "@/components/marketing/nucrew-signature";
import { WaitlistForm } from "@/components/marketing/waitlist-form";
import { copyrightYear, site } from "@/lib/site";

export function ComingSoonPage() {
  return (
    <div className="coming-soon">
      <header className="coming-soon-top">
        <LogoLockup size={42} />
      </header>
      <main className="coming-soon-main">
        <p className="coming-soon-kicker">Coming Soon</p>
        <h1>Join the waitlist</h1>
        <p className="coming-soon-lede">Enter your email to speak with our team about signing up</p>
        <p className="coming-soon-copy">
          Cobba Bot is being finished for workforce mobilisation. Onboarding, end to end. It never sleeps.
        </p>
        <Suspense fallback={<div className="m-email" />}>
          <WaitlistForm compact />
        </Suspense>
        <p className="coming-soon-note">Your data is stored in Sydney, Australia.</p>
      </main>
      <footer className="coming-soon-foot">
        <p>© {copyrightYear} Cobba Bot · ABN {site.abn}</p>
        <NucrewSignature />
        <Link className="coming-soon-staff" href="/sign-in">Staff</Link>
      </footer>
    </div>
  );
}
