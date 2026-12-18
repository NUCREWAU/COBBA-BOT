import type { ReactNode } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LogoLockup } from "@/components/brand/logo";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/guard";
import { tenantLogo } from "@/lib/brand/logo";
import { loadBusinessProfile } from "@/lib/brand/profile";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const instant = false;

export default async function AppLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="app-shell">
        <p className="sample-banner">This copy is not connected to the Sydney database.</p>
      </div>
    );
  }
  const session = await requireUser();
  const staff = session.profile.role !== "candidate";
  const manager = session.profile.role === "owner" || session.profile.role === "admin";
  const logo = await tenantLogo(session.supabase, session.profile.tenant_id);
  const profile = staff ? await loadBusinessProfile(session.supabase, session.profile.tenant_id) : null;
  const gated = Boolean(profile?.ready && !profile.complete);
  const path = (await headers()).get("x-cobba-path") ?? "";
  if (gated && path && path !== "/app/setup/business") redirect("/app/setup/business");
  return (
    <div className="app-shell">
      <header className="app-bar">
        <Link href={gated ? "/app/setup/business" : "/app"} aria-label={logo.name || "Workspace"}>
          {logo.path ? (
            // The tenant logo replaces the product mark when one is uploaded.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="brand-mark" src="/api/brand/logo" alt={logo.name || "Company logo"} />
          ) : (
            <LogoLockup size={40} />
          )}
        </Link>
        <nav className="desk-nav">
          {gated ? (
            <Link href="/app/setup/business">Stage 1 · Business Setup</Link>
          ) : (
            <>
              <Link href="/app">Dashboard</Link>
              <Link href="/app/setup/business">Business Setup</Link>
              <Link href="/app/mobilisation">Onboarding</Link>
              {staff ? <Link href="/app/setup">Template Builder</Link> : null}
              {staff ? <Link href="/app/people">Add New Hire</Link> : null}
              {manager ? <Link href="/app/team">Team</Link> : null}
              {manager ? <Link href="/app/billing">Billing</Link> : null}
            </>
          )}
          <form action={signOut}>
            <button className="text-button" type="submit">Log out</button>
          </form>
        </nav>
      </header>
      <div className="desk">{children}</div>
    </div>
  );
}
