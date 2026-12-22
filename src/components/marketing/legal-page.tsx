import type { ReactNode } from "react";
import Link from "next/link";
import { LogoLockup } from "@/components/brand/logo";
import { ComingSoonStage } from "@/components/marketing/coming-soon-stage";
import { MarketingShell } from "@/components/marketing/site-chrome";
import { NucrewSignature } from "@/components/marketing/nucrew-signature";
import { comingSoonEnabled } from "@/lib/coming-soon";
import { copyrightYear, site } from "@/lib/site";

export function LegalPage({ kicker, title, children, className }: { kicker: string; title: string; children: ReactNode; className?: string }) {
  if (comingSoonEnabled()) {
    return (
      <div className="coming-soon coming-soon-legal">
        <ComingSoonStage />
        <header className="coming-soon-top">
          <Link href="/" aria-label="Cobba Bot">
            <LogoLockup size={40} />
          </Link>
          <Link className="coming-soon-login" href="/">Back</Link>
        </header>
        <main className={`legal coming-soon-legal-main${className ? ` ${className}` : ""}`}>
          <p className="lean-kicker">{kicker}</p>
          <h1>{title}</h1>
          {children}
        </main>
        <footer className="coming-soon-foot">
          <p>© {copyrightYear} Cobba Bot · ABN {site.abn}</p>
          <NucrewSignature />
          <nav aria-label="Legal links">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </nav>
        </footer>
      </div>
    );
  }

  return (
    <MarketingShell>
      <main className={`legal${className ? ` ${className}` : ""}`}>
        <p className="lean-kicker">{kicker}</p>
        <h1>{title}</h1>
        {children}
      </main>
    </MarketingShell>
  );
}
