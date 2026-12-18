import type { Metadata } from "next";
import Link from "next/link";
import { PortalHero } from "@/components/app/portal-hero";
import { StageFlow } from "@/components/app/stage-flow";
import { requireDesk } from "@/lib/auth/guard";
import { tenantLogo } from "@/lib/brand/logo";
import { loadBusinessProfile } from "@/lib/brand/profile";
import { loadOnboardingList, readiness } from "@/lib/platform/onboarding-view";

export const metadata: Metadata = { title: "Dashboard | Cobba Bot" };
export const instant = false;

function soon(start: string | null) {
  if (!start) return false;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(new Date());
  const limit = new Date(`${today}T00:00:00+08:00`);
  limit.setDate(limit.getDate() + 14);
  const end = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(limit);
  return start >= today && start <= end;
}

export default async function DashboardPage() {
  const session = await requireDesk();
  const logo = await tenantLogo(session.supabase, session.profile.tenant_id);
  const profile = await loadBusinessProfile(session.supabase, session.profile.tenant_id);
  const list = await loadOnboardingList(session.supabase);
  const live = list.rows.filter((row) => row.run_state !== "archived");
  const active = live.filter((row) => row.run_state === "running").length;
  const avg = live.length === 0 ? 0 : Math.round(live.reduce((sum, row) => sum + readiness(row), 0) / live.length);
  const starting = live.filter((row) => row.run_state !== "complete" && soon(row.start_on)).length;
  const attention = live.filter((row) => row.run_state === "paused" || (row.mobilisation_items ?? []).some((item) => item.status === "needs_you")).length;
  const templates = await session.supabase.from("templates").select("id", { count: "exact", head: true });
  const templateCount = templates.count ?? 0;
  return (
    <section>
      <PortalHero logoSrc={logo.path ? "/api/brand/logo" : null} name={logo.name} />
      <p className="sheet-kicker">Dashboard</p>
      <h1 className="desk-title">Your 3-stage onboarding flow</h1>
      <p className="form-note">Start at Stage 1. Template Builder opens after Business Setup is green. Add New Hire sends people onto Onboarding, sorted by start date.</p>
      <StageFlow businessComplete={!profile.ready || profile.complete} templateCount={templateCount} activeCount={active} />
      <div className="kpi-grid">
        <article><span>Active onboardings</span><strong>{active}</strong></article>
        <article><span>Avg readiness</span><strong>{avg}%</strong></article>
        <article><span>Starting soon</span><strong>{starting}</strong></article>
        <article><span>Attention needed</span><strong>{attention}</strong></article>
      </div>
      <div className="kpi-links">
        <Link href="/app/setup/business">Business Setup</Link>
        <Link href="/app/setup">Template Builder</Link>
        <Link href="/app/people">Add New Hire</Link>
        <Link href="/app/mobilisation">Open onboarding</Link>
      </div>
    </section>
  );
}
