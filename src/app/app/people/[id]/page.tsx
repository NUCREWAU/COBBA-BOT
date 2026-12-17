import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/app/action-form";
import { RefereeFields } from "@/components/app/referee-fields";
import { requireDesk } from "@/lib/auth/guard";
import { updateCandidate } from "@/lib/platform/actions";

export const metadata: Metadata = { title: "Person | Cobba Bot" };
export const instant = false;

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-state">This page is for the team.</p>;
  const person = await session.supabase.from("candidates").select("id, full_name, email, phone").eq("id", id).maybeSingle();
  if (!person.data) notFound();
  const referees = await session.supabase
    .from("referees")
    .select("id, first_name, surname, company, position_title, email, mobile")
    .eq("candidate_id", id)
    .order("created_at");
  return (
    <section>
      <p><Link href="/app/people">People</Link></p>
      <h1 className="desk-title">{person.data.full_name}</h1>
      <ActionForm action={updateCandidate} submit="Save person">
        <input type="hidden" name="candidateId" value={person.data.id} />
        <label htmlFor="fullName">Full name</label>
        <input id="fullName" name="fullName" required maxLength={120} defaultValue={person.data.full_name} />
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" maxLength={200} defaultValue={person.data.email ?? ""} />
        <label htmlFor="phone">Mobile</label>
        <input id="phone" name="phone" type="tel" maxLength={40} defaultValue={person.data.phone ?? ""} />
        <RefereeFields
          rows={(referees.data ?? []).map((row) => ({
            id: row.id,
            firstName: row.first_name,
            surname: row.surname,
            company: row.company,
            position: row.position_title,
            email: row.email ?? "",
            mobile: row.mobile ?? "",
          }))}
        />
      </ActionForm>
    </section>
  );
}
