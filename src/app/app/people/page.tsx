import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/app/action-form";
import { RefereeFields } from "@/components/app/referee-fields";
import { requireDesk } from "@/lib/auth/guard";
import { saveCandidate, startMobilisation } from "@/lib/platform/actions";

export const metadata: Metadata = { title: "People | Cobba Bot" };
export const instant = false;

export default async function PeoplePage() {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-state">This page is for the team.</p>;
  const people = await session.supabase.from("candidates").select("id, full_name").order("created_at", { ascending: false });
  const templates = await session.supabase.from("templates").select("id, name").order("created_at", { ascending: false });
  return (
    <section className="desk-grid">
      <div>
        <p className="sheet-kicker">People</p>
        <h1 className="desk-title">Add a person</h1>
        <ActionForm action={saveCandidate} submit="Save person">
          <label htmlFor="fullName">Full name</label>
          <input id="fullName" name="fullName" required maxLength={120} placeholder="Full name" />
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" maxLength={200} placeholder="Email, optional" />
          <label htmlFor="phone">Mobile</label>
          <input id="phone" name="phone" type="tel" maxLength={40} placeholder="Mobile, optional" />
          <p className="form-note">Add at least two referees. On deploy, Cobba Bot emails each one that has an address. If mail is not connected, the request is written on the timeline and the form link stays on the mobilisation.</p>
          <RefereeFields />
        </ActionForm>
        {!people.error && (people.data ?? []).length === 0 ? <p className="empty-state">No one has been added yet.</p> : null}
        <ul className="data-list">
          {(people.data ?? []).map((person) => (
            <li key={person.id}><Link href={`/app/people/${person.id}`}>{person.full_name}</Link></li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="desk-title">Deploy a mobilisation</h2>
        <p className="form-note">Deploy starts the bot immediately. It texts and emails the checklist when those are connected. Until then each send is written on the timeline, and the checklist link keeps the mobilisation moving.</p>
        {(templates.data ?? []).length === 0 ? (
          <p className="empty-state">
            Add a template first. <Link href="/app/setup">Open setup</Link>
          </p>
        ) : (
          <ActionForm action={startMobilisation} submit="Deploy">
            <label htmlFor="candidateId">Person</label>
            <select id="candidateId" name="candidateId" required defaultValue="">
              <option value="" disabled>Choose a person</option>
              {(people.data ?? []).map((person) => (
                <option key={person.id} value={person.id}>{person.full_name}</option>
              ))}
            </select>
            <label htmlFor="templateId">Template</label>
            <select id="templateId" name="templateId" required defaultValue="">
              <option value="" disabled>Choose a template</option>
              {(templates.data ?? []).map((template) => (
                <option key={template.id} value={template.id}>{template.name}</option>
              ))}
            </select>
            <label htmlFor="startOn">Start date</label>
            <input id="startOn" name="startOn" type="date" />
          </ActionForm>
        )}
      </div>
    </section>
  );
}
