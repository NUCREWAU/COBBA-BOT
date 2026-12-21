"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { MarketingLockup } from "@/components/marketing/marketing-lockup";
import { NucrewSignature } from "@/components/marketing/nucrew-signature";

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
    </main>
  );
}
