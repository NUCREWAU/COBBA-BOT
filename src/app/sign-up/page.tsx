import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/app/action-form";
import { MarketingShell } from "@/components/marketing/site-chrome";
import { signUpOwner } from "@/lib/auth/actions";

export const metadata: Metadata = {
  title: "Create an account | Cobba Bot",
  description: "Create an empty Cobba Bot company. You add your own clients, templates and checklists after sign-up.",
};

export default function SignUpPage() {
  return (
    <MarketingShell>
      <main className="m-wrap" style={{ paddingTop: 48, paddingBottom: 120, maxWidth: 760 }}>
        <p className="m-kicker">Create an account</p>
        <h1 className="m-h2">
          Start with an <span className="m-accent">empty</span> company
        </h1>
        <p className="m-lede">
          This creates your company in Sydney. It does not add clients, checklists or people. You set those up after you log in.
        </p>
        <ActionForm action={signUpOwner} className="m-form" buttonClass="m-trial" submit="Create account">
          <label className="m-sr" htmlFor="fullName">Your name</label>
          <input id="fullName" name="fullName" required maxLength={120} placeholder="Your name" autoComplete="name" />
          <label className="m-sr" htmlFor="company">Company name</label>
          <input id="company" name="company" required maxLength={160} placeholder="Company name" autoComplete="organization" />
          <label className="m-sr" htmlFor="email">Work email</label>
          <input id="email" name="email" type="email" required maxLength={200} placeholder="Work email" autoComplete="email" />
          <label className="m-sr" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={10} maxLength={200} placeholder="Password, at least 10 characters" autoComplete="new-password" />
        </ActionForm>
        <p className="m-lede">
          Already have an account? <Link href="/sign-in">Log in</Link>
        </p>
      </main>
    </MarketingShell>
  );
}
