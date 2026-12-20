"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LogoLockup } from "@/components/brand/logo";
import { ComingSoonOrbit } from "@/components/marketing/coming-soon-orbit";
import { ComingSoonStage } from "@/components/marketing/coming-soon-stage";
import { NucrewSignature } from "@/components/marketing/nucrew-signature";
import { comingSoonEnabled } from "@/lib/coming-soon";
import { copyrightYear, site } from "@/lib/site";

function LegalLabel({ children, href }: { children: string; href: string }) {
  if (comingSoonEnabled()) {
    return <span className="coming-soon-legal-label cursor-default select-none">{children}</span>;
  }
  return <Link href={href}>{children}</Link>;
}

export function SignInShell({ children }: { children: ReactNode }) {
  return (
    <main className="signin">
      <ComingSoonStage />
      <div className="signin-frame">
        <section className="signin-brand">
          <Link className="signin-lockup" href="/" aria-label="Cobba Bot home">
            <LogoLockup size={40} />
          </Link>
          <div className="signin-orbit">
            <ComingSoonOrbit />
          </div>
          <h1>
            <span>Workforce</span>
            <span>management.</span>
            <em>On autopilot.</em>
          </h1>
          <p className="signin-copy">24/7, 365 days of the year. It never sleeps.</p>
        </section>
        <section className="signin-card-wrap">{children}</section>
      </div>
      <footer className="signin-page-foot">
        <p>© {copyrightYear} Cobba Bot · ABN {site.abn}</p>
        <NucrewSignature />
        <nav aria-label="Sign in links">
          <LegalLabel href="/privacy">Privacy</LegalLabel>
          <LegalLabel href="/terms">Terms</LegalLabel>
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </nav>
      </footer>
    </main>
  );
}
