import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/site-chrome";

export const metadata: Metadata = {
  title: "Log in | Cobba Bot",
  description: "Customer log in for Cobba Bot. Staff sign-in with two-factor arrives in the next release.",
};

export default function SignInPage() {
  return (
    <MarketingShell>
      <main className="m-wrap" style={{ paddingTop: 48, paddingBottom: 120, maxWidth: 760 }}>
        <p className="m-kicker">Log in</p>
        <h1 className="m-h2">
          Accounts open <span className="m-accent">next</span>
        </h1>
        <p className="m-lede">
          Staff log in, with a required second factor, is the next build. This page is the doorway. It does not take a password yet.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
          <Link href="/start-trial" className="m-trial">Start 7-day trial →</Link>
          <Link href="/book-demo" style={{ color: "#FFFFFF", textDecoration: "none", padding: "13px 18px", borderRadius: 999, border: "1px solid rgba(255,255,255,.25)" }}>Book a demo</Link>
        </div>
      </main>
    </MarketingShell>
  );
}
