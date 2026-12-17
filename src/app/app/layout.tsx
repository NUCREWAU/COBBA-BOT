import type { ReactNode } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LogoLockup } from "@/components/brand/logo";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/guard";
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
  const path = (await headers()).get("x-cobba-path") ?? "";
  const staff = session.profile.role !== "candidate";
  const passed = session.verified && session.assurance === "aal2";
  if (path.startsWith("/app/mfa")) {
    if (staff && passed) redirect("/app/mobilisation");
  } else if (staff && !passed) {
    redirect("/app/mfa");
  }
  const manager = session.profile.role === "owner" || session.profile.role === "admin";
  return (
    <div className="app-shell">
      <header className="app-bar">
        <Link href="/app/mobilisation" aria-label="Cobba Bot workspace">
          <LogoLockup size={40} />
        </Link>
        <nav className="desk-nav">
          <Link href="/app/mobilisation">Mobilisations</Link>
          {staff ? <Link href="/app/people">People</Link> : null}
          {staff ? <Link href="/app/setup">Setup</Link> : null}
          {manager ? <Link href="/app/team">Team</Link> : null}
          {manager ? <Link href="/app/billing">Billing</Link> : null}
          <form action={signOut}>
            <button className="text-button" type="submit">Log out</button>
          </form>
        </nav>
      </header>
      <div className="desk">{children}</div>
    </div>
  );
}
