import "server-only";

import { requireApiUser } from "@/lib/auth/guard";
import { getCustomer, getSites } from "@/lib/hire/data";
import { getMemberOrNull } from "@/lib/hire/session";
import { isAccountApproved, isSetupFilled, setupDoneCount } from "@/lib/hire/setup";
import type { EscalationActor } from "./escalate";
import { assistantBlockedPath, sectionFromPathname, type AssistantSection } from "./sections";

export type AssistantActor = EscalationActor & {
  source: "portal" | "app";
  accountFacts: string;
};

export async function resolveAssistantActor(pathname: string): Promise<
  { actor: AssistantActor; section: AssistantSection; response: null } | { actor: null; section: null; response: Response }
> {
  if (assistantBlockedPath(pathname)) {
    return { actor: null, section: null, response: Response.json({ ok: false, message: "This page is for the team." }, { status: 403 }) };
  }
  const section = sectionFromPathname(pathname);
  if (!section) {
    return { actor: null, section: null, response: Response.json({ ok: false, message: "Ask from a portal page." }, { status: 400 }) };
  }

  if (pathname.startsWith("/app/team/")) {
    const { nucrewTeamActor } = await import("@/lib/hire/team-gate");
    const team = await nucrewTeamActor();
    if (!team) {
      return { actor: null, section: null, response: Response.json({ ok: false, message: "This page is not available." }, { status: 404 }) };
    }
    return {
      actor: {
        source: "app",
        customerName: "NUCREW team",
        userName: team.name,
        userEmail: team.email,
        userId: team.email,
        customerId: "",
        role: "admin",
        accountFacts: "NUCREW team area. Do not reveal internal payroll system links.",
      },
      section: section ?? "settings",
      response: null,
    };
  }

  if (pathname === "/portal" || pathname.startsWith("/portal/")) {
    const member = await getMemberOrNull();
    if (!member) {
      return { actor: null, section: null, response: Response.json({ ok: false, message: "Sign in first." }, { status: 401 }) };
    }
    const [customer, sites] = await Promise.all([getCustomer(member.customerId), getSites(member.customerId)]);
    const done = customer ? setupDoneCount(customer, sites.length) : 0;
    const filled = customer ? isSetupFilled(customer, sites) : false;
    const approved = customer ? isAccountApproved(customer) : false;
    const accountFacts = customer
      ? `Customer ${customer.name}. Set-up ${done} of 6. Steps filled: ${filled ? "yes" : "no"}. Approval: ${approved ? "approved" : customer.approval_status || "not approved"}. Plan: ${customer.plan_tier || "none"}.`
      : `Customer ${member.customerName}.`;
    return {
      actor: {
        source: "portal",
        customerName: member.customerName,
        userName: member.fullName,
        userEmail: member.email,
        userId: member.userId,
        customerId: member.customerId,
        role: member.role,
        accountFacts,
      },
      section,
      response: null,
    };
  }

  const gate = await requireApiUser();
  if (gate.response) return { actor: null, section: null, response: gate.response };
  if (!gate.session) {
    return { actor: null, section: null, response: Response.json({ ok: false, message: "Sign in first." }, { status: 401 }) };
  }
  if (gate.session.profile.role === "candidate") {
    return { actor: null, section: null, response: Response.json({ ok: false, message: "This page is for the team." }, { status: 403 }) };
  }
  const tenant = await gate.session.supabase.from("tenants").select("name").eq("id", gate.session.profile.tenant_id).maybeSingle();
  const customerName = String(tenant.data?.name ?? "your company");
  return {
    actor: {
      source: "app",
      customerName,
      userName: gate.session.profile.full_name || "You",
      userEmail: gate.session.user.email ?? "",
      userId: gate.session.profile.id,
      customerId: gate.session.profile.tenant_id,
      role: gate.session.profile.role,
      accountFacts: `Company ${customerName}.`,
    },
    section,
    response: null,
  };
}

export function readChatTurns(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as { role?: unknown; body?: unknown };
      const role = row.role === "user" ? "user" : row.role === "assistant" ? "assistant" : null;
      const body = String(row.body ?? "").trim();
      if (!role || !body) return null;
      return { role, body: body.slice(0, 1000) };
    })
    .filter((item): item is { role: "user" | "assistant"; body: string } => Boolean(item))
    .slice(-20);
}
