import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AssistantDock } from "@/components/portal/assistant";
import { LiveDesk } from "@/components/portal/live";
import { PortalShell } from "@/components/portal/shell";
import { requireUser } from "@/lib/auth/guard";
import { loadBusinessProfile } from "@/lib/brand/profile";
import { loadDesk, loadPortalBrand } from "@/lib/portal/load";
import { formatAuTime } from "@/lib/portal/present";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: { default: "Mobilisations", template: "%s" },
  description: "Mobilisations for your company.",
  openGraph: { title: "Mobilisations", description: "Mobilisations for your company." },
};
export const instant = false;

export default async function AppLayout({ children }: { children: ReactNode }) {
  const headerListEarly = await headers();
  const earlyPath = headerListEarly.get("x-request-path") || headerListEarly.get("x-cobba-path") || "";
  if (/^\/app\/team\/(review|searches|approvals|payroll|rates|esign|admins)(\/|$)/.test(earlyPath)) {
    return <>{children}</>;
  }
  if (!isSupabaseConfigured()) {
    return (
      <div className="portal">
        <p className="empty-copy">This copy is not connected to the Sydney database.</p>
      </div>
    );
  }
  const session = await requireUser();
  const staff = session.profile.role !== "candidate";
  const headerList = await headers();
  const path = headerList.get("x-cobba-path") ?? "";
  const candidate = headerList.get("x-cobba-candidate") ?? "";
  const profile = staff ? await loadBusinessProfile(session.supabase, session.profile.tenant_id) : null;
  const gated = Boolean(profile?.ready && !profile.complete);
  if (gated && path && path !== "/app/setup/business") redirect("/app/setup/business");
  if (path.startsWith("/app/setup/business")) {
    return (
      <div className="portal">
        {children}
        {staff ? <AssistantDock staff /> : null}
      </div>
    );
  }
  const brand = await loadPortalBrand(session.supabase, session.profile.tenant_id);
  const desk = staff ? await loadDesk(session.supabase) : { needs: 0, inMobe: 0, running: 0, updatedAt: null as string | null, cards: [] };
  const at = desk.updatedAt ? formatAuTime(desk.updatedAt) : "—";
  return (
    <>
      {path === "/app" ? <LiveDesk /> : null}
      <PortalShell
        name={brand.name}
        logo={brand.logo}
        accent={brand.accent}
        user={session.profile.full_name || "You"}
        role={session.profile.role}
        needs={desk.needs}
        working={desk.running}
        path={path || "/app"}
        candidateOpen={path === "/app" && Boolean(candidate)}
        at={at}
      >
        {children}
      </PortalShell>
    </>
  );
}
