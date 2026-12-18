import type { Metadata } from "next";
import { connection } from "next/server";
import { SignInStage } from "@/components/marketing/sign-in-stage";

export const instant = false;

export const metadata: Metadata = {
  title: "Log in | Cobba Bot",
  description: "Log in to Cobba Bot. Onboarding, end to end. On autopilot.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; reset?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const notice = params.notice === "ended" ? "Your session ended. Sign in again." : "";
  return <SignInStage notice={notice} start={params.reset === "1" ? "inbox" : "login"} />;
}
