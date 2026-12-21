"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import CobbaRing from "@/components/cobba-ring/CobbaRing";
import { ComingSoonStage } from "@/components/marketing/coming-soon-stage";
import { MarketingLockup } from "@/components/marketing/marketing-lockup";
import { NucrewSignature } from "@/components/marketing/nucrew-signature";
import { comingSoonEnabled } from "@/lib/coming-soon";
import { site } from "@/lib/site";

function LegalLabel({ children, href }: { children: string; href: string }) {
  if (comingSoonEnabled()) {
    return <span className="coming-soon-legal-label cursor-default select-none">{children}</span>;
  }
  return <Link href={href}>{children}</Link>;
}

export function SignInShell({ children }: { children: ReactNode }) {
  return (
    <main className="signin signin-suite">
      <ComingSoonStage />
      <section className="signin-brand">
        <Link className="signin-lockup" href="/" aria-label="Cobba Bot home">
          <MarketingLockup size={36} />
        </Link>
        <p className="signin-kicker">
          <span className="coming-soon-beacon" />
          ONE LOGIN · HIRE · ONBOARD · PAY
        </p>
        <h1>
          <span>Workforce</span>
          <span>management.</span>
          <em>On autopilot.</em>
        </h1>
        <p className="signin-lead">
          Cobba kept working while you were away. Log in to see who&apos;s been screened, who&apos;s mobilising and who&apos;s payroll ready.
        </p>
        <div className="signin-ring">
          <CobbaRing size="md" />
        </div>
        <p className="signin-made">MADE IN PERTH · DATA STORED IN AUSTRALIA · 24/7 · 365</p>
      </section>
      <section className="signin-panel">
        <div className="signin-panel-inner">
          {children}
          <NucrewSignature />
          <nav aria-label="Sign in links">
            <LegalLabel href="/privacy">Privacy</LegalLabel>
            <LegalLabel href="/terms">Terms</LegalLabel>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </nav>
        </div>
      </section>
    </main>
  );
}
