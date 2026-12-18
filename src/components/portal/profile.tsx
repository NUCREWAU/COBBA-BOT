import Link from "next/link";
import { buildPack, sendPack } from "@/lib/platform/actions";
import { logContact } from "@/lib/portal/actions";
import { ActionForm } from "@/components/app/action-form";

export function ProfileView({
  id,
  name,
  role,
  client,
  site,
  start,
  phone,
  email,
  roster,
  pay,
  recruiter,
  notes,
  contacts,
  documents,
  packId,
  notice,
}: {
  id: string;
  name: string;
  role: string;
  client: string;
  site: string;
  start: string;
  phone: string;
  email: string;
  roster: string;
  pay: string;
  recruiter: string;
  notes: string;
  contacts: { id: string; at: string; by: string; channel: string; note: string }[];
  documents: { id: string; name: string; status: string }[];
  packId: string;
  notice: string;
}) {
  return (
    <div className="profile-grid">
      <section className="portal-card pad">
        <p><Link href={`/app?c=${id}`}>‹ Mobilisations</Link></p>
        <h2>{name}</h2>
        <div className="chips">
          <span className="chip">{client}</span>
          <span className="chip">{site}</span>
          <span className="chip">{role}</span>
          <span className="chip">{start || "No start date"}</span>
        </div>
        <dl className="facts">
          <div><dt>Mobile</dt><dd>{phone || "—"}</dd></div>
          <div><dt>Email</dt><dd>{email || "—"}</dd></div>
          <div><dt>Roster</dt><dd>{roster || "—"}</dd></div>
          <div><dt>Pay rate</dt><dd>{pay || "—"}</dd></div>
          <div><dt>Recruiter</dt><dd>{recruiter || "—"}</dd></div>
        </dl>
        <h3>Notes</h3>
        <p>{notes || "No notes for Cobba Bot yet."}</p>
      </section>
      <section className="portal-card pad">
        <h3>Documents</h3>
        {documents.length === 0 ? <p>No files yet.</p> : (
          <ul className="plain-list">
            {documents.map((file) => (
              <li key={file.id}><a href={`/api/documents/${file.id}`}>{file.name}</a> <span className="meta">{file.status}</span></li>
            ))}
          </ul>
        )}
        <h3>Contact history</h3>
        {contacts.length === 0 ? <p>No calls, texts or notes logged yet.</p> : (
          <ul className="plain-list">
            {contacts.map((row) => (
              <li key={row.id}><span className="meta">{row.at.slice(0, 16).replace("T", " ")} · {row.channel} · {row.by}</span><br />{row.note}</li>
            ))}
          </ul>
        )}
        <ActionForm action={logContact} submit="Log contact" className="portal-inline" buttonClass="btn">
          <input type="hidden" name="mobilisationId" value={id} />
          <label>Channel
            <select className="portal-select" name="channel" defaultValue="note">
              <option value="call">Call</option>
              <option value="sms">Text</option>
              <option value="email">Email</option>
              <option value="note">Note</option>
            </select>
          </label>
          <label>Note<textarea className="portal-field" name="note" required maxLength={240} /></label>
        </ActionForm>
        <h3>Mobe Pack</h3>
        <p>Build the zip here. Nothing is emailed until you press send.</p>
        {notice ? <p>{notice}</p> : null}
        <ActionForm action={buildPack} submit="Build zip" className="portal-inline" buttonClass="btn">
          <input type="hidden" name="mobilisationId" value={id} />
        </ActionForm>
        {packId ? <p><a className="btn-ghost" href={`/api/packs/${packId}`}>Download Mobe Pack</a></p> : null}
        <ActionForm action={sendPack} submit="Send Mobe Pack" className="portal-inline" buttonClass="btn amber">
          <input type="hidden" name="mobilisationId" value={id} />
        </ActionForm>
      </section>
    </div>
  );
}
