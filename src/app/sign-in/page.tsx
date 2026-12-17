import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ActionForm } from "@/components/app/action-form";
import { MarketingShell } from "@/components/marketing/site-chrome";
import { requestSmsCode, sendMagicLink, signInStaff, verifySmsCode } from "@/lib/auth/actions";

export const instant = false;

export const metadata: Metadata = {
  title: "Log in | Cobba Bot",
  description: "Log in to Cobba Bot. Team accounts use a password and an authenticator. Candidates can use an email link.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  await connection();
  const params = await searchParams;
  return (
    <MarketingShell>
      <main className="m-wrap" style={{ paddingTop: 48, paddingBottom: 120, maxWidth: 760 }}>
        <p className="m-kicker">Log in</p>
        <h1 className="m-h2">
          Open your <span className="m-accent">workspace</span>
        </h1>
        {params.notice === "ended" ? <p className="m-lede">Your session ended. Sign in again.</p> : null}
        <h2 className="m-kicker" style={{ marginTop: 36 }}>Team</h2>
        <ActionForm action={signInStaff} className="m-form" buttonClass="m-trial" submit="Log in">
          <label className="m-sr" htmlFor="email">Work email</label>
          <input id="email" name="email" type="email" required maxLength={200} placeholder="Work email" autoComplete="username" />
          <label className="m-sr" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={10} maxLength={200} placeholder="Password" autoComplete="current-password" />
        </ActionForm>
        <p className="m-lede">
          New company? <Link href="/sign-up">Create an empty account</Link>
        </p>
        <h2 className="m-kicker" style={{ marginTop: 36 }}>Email link</h2>
        <ActionForm action={sendMagicLink} className="m-form" buttonClass="m-trial" submit="Email me a link">
          <label className="m-sr" htmlFor="magic-email">Email</label>
          <input id="magic-email" name="email" type="email" required maxLength={200} placeholder="Email" autoComplete="email" />
        </ActionForm>
        <h2 className="m-kicker" style={{ marginTop: 36 }}>Text code</h2>
        <ActionForm action={requestSmsCode} className="m-form" buttonClass="m-trial" submit="Text me a code">
          <label className="m-sr" htmlFor="phone">Mobile</label>
          <input id="phone" name="phone" type="tel" required maxLength={40} placeholder="Mobile" autoComplete="tel" />
        </ActionForm>
        <ActionForm action={verifySmsCode} className="m-form" buttonClass="m-trial" submit="Use code">
          <label className="m-sr" htmlFor="code-phone">Mobile</label>
          <input id="code-phone" name="phone" type="tel" required maxLength={40} placeholder="Same mobile" autoComplete="tel" />
          <label className="m-sr" htmlFor="code">6 digit code</label>
          <input id="code" name="code" inputMode="numeric" required minLength={6} maxLength={6} placeholder="6 digit code" autoComplete="one-time-code" />
        </ActionForm>
      </main>
    </MarketingShell>
  );
}
