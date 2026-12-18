import type { Metadata } from "next";
import { Dashboard } from "@/components/portal/dashboard";
import { requireDesk } from "@/lib/auth/guard";
import { loadBusinessProfile } from "@/lib/brand/profile";
import { loadDesk } from "@/lib/portal/load";

export const metadata: Metadata = { title: "Mobilisations" };
export const instant = false;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ c?: string; q?: string; notice?: string }> }) {
  const query = await searchParams;
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-copy">This page is for the team.</p>;
  const [desk, profile, templates] = await Promise.all([
    loadDesk(session.supabase),
    loadBusinessProfile(session.supabase, session.profile.tenant_id),
    session.supabase.from("templates").select("id", { count: "exact", head: true }),
  ]);
  const at = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Perth", hour: "numeric", minute: "2-digit" }).format(new Date());
  const businessDone = !profile.ready || profile.complete;
  const templateCount = templates.count ?? 0;
  const setup = businessDone && templateCount > 0 ? "done" : businessDone ? "templates" : "open";
  return (
    <>
      {query.notice ? <p className="form-error">{query.notice}</p> : null}
      <Dashboard
        cards={desk.cards}
        week={desk.week}
        average={desk.average}
        inMobe={desk.inMobe}
        needs={desk.needs}
        clients={desk.clients}
        selected={query.c ?? ""}
        query={query.q ?? ""}
        at={at}
        me={session.profile.full_name || ""}
        setup={setup}
      />
    </>
  );
}
