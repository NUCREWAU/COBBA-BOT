import type { Metadata } from "next";
import { ActionForm } from "@/components/app/action-form";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { inviteTeammate, renameCompany } from "@/lib/platform/actions";

export const metadata: Metadata = { title: "Team | Cobba Bot" };
export const instant = false;

export default async function TeamPage() {
  const session = await requireDesk();
  if (!canWriteSetup(session.profile.role)) return <p className="empty-state">This page is for an owner or admin.</p>;
  const company = await session.supabase.from("tenants").select("name").eq("id", session.profile.tenant_id).maybeSingle();
  const people = await session.supabase.from("profiles").select("id, full_name, role").order("created_at");
  const candidates = await session.supabase.from("candidates").select("id, full_name").order("full_name");
  const invites = await session.supabase.from("invites").select("id, email, role, accepted_at").order("created_at", { ascending: false });
  const activity = await session.supabase
    .from("audit_log")
    .select("id, action, entity, created_at")
    .order("created_at", { ascending: false })
    .limit(20);
  return (
    <section className="desk-grid">
      <div>
        <p className="sheet-kicker">Team</p>
        <h1 className="desk-title">{company.data?.name || "Company"}</h1>
        {session.profile.role === "owner" ? (
          <ActionForm action={renameCompany} submit="Rename company">
            <label htmlFor="company-name">Company name</label>
            <input id="company-name" name="name" required maxLength={160} defaultValue={company.data?.name ?? ""} />
          </ActionForm>
        ) : null}
        <h2>People with access</h2>
        <ul className="data-list">
          {(people.data ?? []).map((person) => (
            <li key={person.id}><span>{person.full_name || "Unnamed"}</span><span>{person.role}</span></li>
          ))}
        </ul>
        <h2>Invites</h2>
        {(invites.data ?? []).length === 0 ? <p className="empty-state">No teammates invited yet.</p> : null}
        <ul className="data-list">
          {(invites.data ?? []).map((invite) => (
            <li key={invite.id}><span>{invite.email}</span><span>{invite.role} · {invite.accepted_at ? "Joined" : "Waiting"}</span></li>
          ))}
        </ul>
        <ActionForm action={inviteTeammate} submit="Create invite">
          <label htmlFor="invite-email">Email</label>
          <input id="invite-email" name="email" type="email" required maxLength={200} placeholder="Email" />
          <label htmlFor="invite-role">Access</label>
          <select id="invite-role" name="role" defaultValue="staff">
            <option value="admin">Admin</option>
            <option value="staff">Staff</option>
            <option value="candidate">Candidate</option>
          </select>
          <label htmlFor="invite-person">Link to a person (candidates)</label>
          <select id="invite-person" name="candidateId" defaultValue="">
            <option value="">No linked person</option>
            {(candidates.data ?? []).map((person) => (
              <option key={person.id} value={person.id}>{person.full_name}</option>
            ))}
          </select>
        </ActionForm>
      </div>
      <div>
        <h2>Recent activity</h2>
        {(activity.data ?? []).length === 0 ? <p className="empty-state">No activity yet.</p> : null}
        <ul className="data-list">
          {(activity.data ?? []).map((row) => (
            <li key={row.id}><span>{row.action} {row.entity}</span><span>{new Date(row.created_at).toLocaleString("en-AU", { timeZone: "Australia/Perth" })}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
