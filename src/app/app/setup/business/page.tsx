import type { Metadata } from "next";
import Link from "next/link";
import { BusinessWizard } from "@/components/app/business-wizard";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { loadBusinessProfile } from "@/lib/brand/profile";

export const metadata: Metadata = { title: "Business Setup | Cobba Bot" };
export const instant = false;

export default async function BusinessSetupPage() {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-state">This page is for the team.</p>;
  const profile = await loadBusinessProfile(session.supabase, session.profile.tenant_id);
  const writer = canWriteSetup(session.profile.role);
  return (
    <section className="business-setup">
      <p className="sheet-kicker">Stage 1 — Business Setup</p>
      <h1 className="desk-title">Welcome. Let’s set up your business.</h1>
      <p className="welcome-copy">
        This is the first step after login. Fill the seven fields below. Each one turns green as it is completed.
        The rest of the portal stays closed until the gate is green, then Stage 2 Template Builder and Stage 3 Add New Hire open.
      </p>
      <ol className="nav-help">
        <li>Upload your logo and save the business details.</li>
        <li>When the gate turns green, open Template Builder and save a Client, Site and Role checklist.</li>
        <li>Then add a new hire, and Deploy from Onboarding to send the white-label form.</li>
      </ol>
      <BusinessWizard
        writer={writer}
        ready={profile.ready}
        logoSaved={profile.checks.logo || Boolean(profile.setupCompletedAt && profile.logoPath)}
        logoSrc={profile.logoPath ? "/api/brand/logo" : null}
        unlocked={profile.complete}
        initial={{
          name: profile.name,
          address: profile.address,
          abn: profile.abn,
          acn: profile.acn,
          phone: profile.phone,
          packEmail: profile.packEmail,
        }}
      />
      {profile.complete ? (
        <p className="stage-next">
          <Link href="/app/setup">Continue to Stage 2 — Template Builder</Link>
        </p>
      ) : null}
    </section>
  );
}
