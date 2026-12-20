import type { Metadata } from "next";
import { connection } from "next/server";
import { SignInStage } from "@/components/marketing/sign-in-stage";

export const instant = false;

const description =
  "Cobba Bot chases, checks and files every onboarding document, books medicals and sends the Mobe Pack. 24/7, 365 days of the year. It never sleeps.";

export const metadata: Metadata = {
  title: "Log in | Cobba Bot",
  description,
  openGraph: { title: "Log in | Cobba Bot", description },
  twitter: { title: "Log in | Cobba Bot", description },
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
