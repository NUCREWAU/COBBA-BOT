import type { Metadata } from "next";
import { connection } from "next/server";
import { AuthCard } from "@/components/marketing/auth-card";
import { MarketingShell } from "@/components/marketing/site-chrome";

export const instant = false;

export const metadata: Metadata = {
  title: "Log in | Cobba Bot",
  description: "Log in to Cobba Bot. Onboarding on autopilot, from offer to mobilized.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; tab?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const notice = params.notice === "ended" ? "Your session ended. Sign in again." : "";
  return (
    <MarketingShell>
      <main className="m-auth-page">
        <AuthCard start={params.tab === "new" ? "new" : "login"} notice={notice} />
      </main>
    </MarketingShell>
  );
}
