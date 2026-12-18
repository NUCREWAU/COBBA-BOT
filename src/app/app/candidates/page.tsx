import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/app/action-form";
import { requireDesk } from "@/lib/auth/guard";
import { importMobilisations } from "@/lib/portal/actions";

export const metadata: Metadata = { title: "Candidates" };
export const instant = false;

export default async function CandidatesPage() {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-copy">This page is for the team.</p>;
  const people = await session.supabase
    .from("candidates")
    .select("id, full_name, email, phone, mobilisations(id, start_on, run_state)")
    .order("full_name");
  return (
    <section className="portal-card pad">
      <p className="kicker">People on a mobilisation</p>
      {(people.data ?? []).length === 0 ? <p className="empty-copy">No candidates yet.</p> : null}
      <ul className="plain-list">
        {(people.data ?? []).map((person) => {
          const mobs = (person.mobilisations ?? []) as { id: string; start_on: string | null; run_state: string }[];
          const open = mobs.find((row) => row.run_state !== "archived") ?? mobs[0];
          return (
            <li key={person.id}>
              {open ? <Link href={`/app?c=${open.id}`}>{person.full_name}</Link> : <strong>{person.full_name}</strong>}
              <span className="meta"> {person.phone || ""} {person.email || ""} {open?.start_on ? `· starts ${open.start_on}` : ""}</span>
            </li>
          );
        })}
      </ul>
      <h2>Import</h2>
      <p>One hire per line. Header: first,last,email,phone,template,start. Start dates use YYYY-MM-DD. The template name must match a saved template. Nothing is texted.</p>
      <ActionForm action={importMobilisations} submit="Import" className="portal-inline" buttonClass="btn">
        <label htmlFor="csv">CSV</label>
        <textarea id="csv" className="portal-field" name="csv" required rows={6} placeholder={"first,last,email,phone,template,start"} />
      </ActionForm>
    </section>
  );
}
