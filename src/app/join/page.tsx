import type { Metadata } from "next";
import { connection } from "next/server";
import { ActionForm } from "@/components/app/action-form";
import { MarketingShell } from "@/components/marketing/site-chrome";
import { acceptInvite } from "@/lib/auth/actions";

export const instant = false;

export const metadata: Metadata = {
  title: "Accept invite | Cobba Bot",
  description: "Accept an invite to a Cobba Bot company. Onboarding on autopilot.",
};

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const token = params.token ?? "";
  return (
    <MarketingShell>
      <main className="m-wrap" style={{ paddingTop: 48, paddingBottom: 120, maxWidth: 760 }}>
        <p className="m-kicker">Invite</p>
        <h1 className="m-h2">
          Join your <span className="m-accent">company</span>
        </h1>
        {token.length < 20 ? (
          <p className="m-lede">This invite link is missing a token. Ask the person who invited you to send it again.</p>
        ) : (
          <ActionForm action={acceptInvite} className="m-form" buttonClass="m-trial" submit="Join">
            <input type="hidden" name="token" value={token} />
            <label className="m-sr" htmlFor="fullName">Your name</label>
            <input id="fullName" name="fullName" required maxLength={120} placeholder="Your name" autoComplete="name" />
            <label className="m-sr" htmlFor="email">Email the invite was sent to</label>
            <input id="email" name="email" type="email" required maxLength={200} placeholder="Email the invite was sent to" autoComplete="email" />
            <label className="m-sr" htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required minLength={10} maxLength={200} placeholder="Password, at least 10 characters" autoComplete="new-password" />
          </ActionForm>
        )}
      </main>
    </MarketingShell>
  );
}
