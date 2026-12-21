"use client";

import Link from "next/link";
import type { ReactNode } from "react";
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
      <div className="signin-stage">
        <Link className="signin-lockup" href="/" aria-label="Cobba Bot home">
          <MarketingLockup size={36} />
        </Link>
        <div className="signin-panel-inner">
          {children}
          <NucrewSignature />
        </div>
      </div>
      <footer className="signin-quiet">
        <Link href="/">Back to home</Link>
        <nav aria-label="Sign in links">
          <LegalLabel href="/privacy">Privacy</LegalLabel>
          <LegalLabel href="/terms">Terms</LegalLabel>
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </nav>
      </footer>
    </main>
  );
}
