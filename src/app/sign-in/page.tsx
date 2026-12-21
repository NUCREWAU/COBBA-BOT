import type { Metadata } from "next";
import { connection } from "next/server";
import { SignInStage } from "@/components/marketing/sign-in-stage";

export const instant = false;

const description =
  "Log in to your Cobba portal. Cobba Bot finds your people, chases, checks and files every onboarding document, and gets them on payroll. 24/7, 365 days of the year. It never sleeps.";

export const metadata: Metadata = {
  title: "Log in | Cobba Bot",
  description,
  openGraph: { title: "Log in | Cobba Bot", description },
  twitter: { title: "Log in | Cobba Bot", description },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; reset?: string; next?: string; error?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const notice = params.notice === "ended"
    ? "Your session ended. Sign in again."
    : params.error === "candidate"
      ? "This sign-in is for COBBA BOT and clients only. Candidates use the link they were sent."
      : params.error === "no-customer"
        ? "This login is not linked to a customer yet."
        : "";
  const next = params.next === "/portal" || params.next?.startsWith("/portal/") ? params.next : "";
  return <SignInStage notice={notice} start={params.reset === "1" ? "inbox" : "login"} next={next} />;
}
