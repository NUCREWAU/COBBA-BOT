import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/app/action-form";
import { RefereeFields } from "@/components/app/referee-fields";
import { requireDesk } from "@/lib/auth/guard";
import { saveCandidate } from "@/lib/platform/actions";

export const metadata: Metadata = { title: "Add New Hire | Cobba Bot" };
export const instant = false;

type Named = { name: string } | { name: string }[] | null;

function named(value: Named) {
  if (Array.isArray(value)) return value[0]?.name ?? "";
  return value?.name ?? "";
}

export default async function PeoplePage() {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-state">This page is for the team.</p>;
  const people = await session.supabase.from("candidates").select("id, full_name").order("created_at", { ascending: false });
  const templates = await session.supabase
    .from("templates")
    .select("id, name, clients(name), sites(name), roles(name)")
    .order("created_at", { ascending: false });
  return (
    <section className="desk-grid">
      <div>
        <p className="sheet-kicker">Stage 3 — Add New Hire</p>
        <h1 className="desk-title">Add New Hire</h1>
        <p className="form-note">Choose a saved template and site, enter the employee details, and Save. They appear immediately on Onboarding, sorted by start date. Open the hire and Deploy to send the white-label form.</p>
        {(templates.data ?? []).length === 0 ? (
          <p className="empty-state">
            Create a checklist first. <Link href="/app/setup">Open Template Builder</Link>
          </p>
        ) : (
          <ActionForm action={saveCandidate} submit="Save">
            <label htmlFor="fullName">Full name</label>
            <input id="fullName" name="fullName" required maxLength={120} placeholder="Full name" />
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" maxLength={200} placeholder="Email, optional" />
            <label htmlFor="phone">Mobile</label>
            <input id="phone" name="phone" type="tel" maxLength={40} placeholder="Mobile, optional" />
            <label htmlFor="templateId">Client / Site / Role template</label>
            <select id="templateId" name="templateId" required defaultValue="">
              <option value="" disabled>Choose a template</option>
              {(templates.data ?? []).map((template) => {
                const row = template as { id: string; name: string; clients: Named; sites: Named; roles: Named };
                const place = [named(row.clients), named(row.sites), named(row.roles)].filter(Boolean).join(" · ");
                return (
                  <option key={row.id} value={row.id}>{place || row.name}</option>
                );
              })}
            </select>
            <label htmlFor="startOn">Start date</label>
            <input id="startOn" name="startOn" type="date" />
            <p className="form-note">Add at least two referees. On deploy, each referee with an email receives the white-label reference request. If mail is not connected, the request is written on the timeline and the form link stays on the onboarding.</p>
            <RefereeFields />
          </ActionForm>
        )}
      </div>
      <div>
        <h2 className="desk-title">Employees</h2>
        {!people.error && (people.data ?? []).length === 0 ? <p className="empty-state">No employees yet.</p> : null}
        <ul className="data-list">
          {(people.data ?? []).map((person) => (
            <li key={person.id}><Link href={`/app/people/${person.id}`}>{person.full_name}</Link></li>
          ))}
        </ul>
        <p className="form-note">Open Onboarding to deploy a saved employee. Deploy sends the live form for that template.</p>
        <p><Link href="/app/mobilisation">Open onboarding</Link></p>
      </div>
    </section>
  );
}
