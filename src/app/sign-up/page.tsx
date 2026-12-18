import type { Metadata } from "next";
import { AuthCard } from "@/components/marketing/auth-card";
import { MarketingShell } from "@/components/marketing/site-chrome";

export const metadata: Metadata = {
  title: "Create an account | Cobba Bot",
  description: "Create an empty Cobba Bot company. You add your own clients, templates and checklists after sign-up.",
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
