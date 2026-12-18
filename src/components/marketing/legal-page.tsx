import type { ReactNode } from "react";
import { MarketingShell } from "@/components/marketing/site-chrome";

export function LegalPage({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <MarketingShell>
      <main className="legal">
        <p className="lean-kicker">{kicker}</p>
        <h1>{title}</h1>
        {children}
      </main>
    </MarketingShell>
  );
}
