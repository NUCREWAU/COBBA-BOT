import type { Metadata } from "next";
import { MfaPanel } from "@/components/app/mfa-panel";
import { requireUser } from "@/lib/auth/guard";

export const metadata: Metadata = { title: "Two-factor | Cobba Bot" };
export const instant = false;

export default async function MfaPage() {
  const session = await requireUser();
  if (session.profile.role === "candidate") {
    return <p className="empty-state">You sign in with an email link. An authenticator is not used on this account.</p>;
  }
  const factors = await session.supabase.auth.mfa.listFactors();
  const verified = (factors.data?.totp ?? []).find((factor) => factor.status === "verified");
  return (
    <section>
      <p className="sheet-kicker">Two-factor</p>
      <h1 className="desk-title">Authenticator</h1>
      <p className="form-note">This page does not block the workspace. Open it from Setup when you want to add or confirm an authenticator.</p>
      <MfaPanel factorId={verified?.id ?? null} />
    </section>
  );
}
