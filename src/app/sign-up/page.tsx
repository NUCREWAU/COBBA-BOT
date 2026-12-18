import type { Metadata } from "next";
import { AuthCard } from "@/components/marketing/auth-card";
import { MarketingShell } from "@/components/marketing/site-chrome";

export const metadata: Metadata = {
  title: "Create an account | Cobba Bot",
  description: "Create a Cobba Bot company. Onboarding on autopilot, from offer to mobilized.",
};

export default function SignUpPage() {
  return (
    <MarketingShell>
      <main className="m-auth-page">
        <AuthCard start="new" />
      </main>
    </MarketingShell>
  );
}
