"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionForm } from "@/components/app/action-form";
import { UploadForm } from "@/components/app/upload-form";
import { buildPack, pauseMobilisation, sendPack, deployMobilisation } from "@/lib/platform/actions";
import { logContact } from "@/lib/portal/actions";

export type ProfileItem = {
  id: string;
  title: string;
  section: string;
  status: string;
  note: string;
  takesFile: boolean;
  who: string;
  when: string;
};

export type ProfileFile = { id: string; name: string; status: string; expiry: string };
export type ProfileContact = { id: string; at: string; label: string; note: string };

const TABS = ["Overview", "Checklist", "Documents", "Contact log", "Details"] as const;

export function FullProfile({
  id,
  first,
  last,
  pct,
  role,
  client,
  site,
  start,
  roster,
  consultant,
  lead,
  phone,
  email,
  pay,
  notes,
  paused,
  needLine,
  items,
  files,
  contacts,
  packId,
  notice,
  tab,
}: {
  id: string;
  first: string;
  last: string;
  pct: number;
  role: string;
  client: string;
  site: string;
  start: string;
  roster: string;
  consultant: string;
  lead: string;
  phone: string;
  email: string;
  pay: string;
  notes: string;
  paused: boolean;
  needLine: string;
  items: ProfileItem[];
  files: ProfileFile[];
  contacts: ProfileContact[];
  packId: string;
  notice: string;
  tab: string;
}) {
  const initial = TABS.find((item) => item.toLowerCase() === tab.toLowerCase()) ?? "Overview";
  const [open, setOpen] = useState<(typeof TABS)[number]>(initial);
  const length = 163;
  const ring = `${Math.max(0, Math.min(length, (pct / 100) * length))} ${length}`;
  const groups = items.reduce<{ label: string; items: ProfileItem[] }[]>((list, item) => {
    const lastGroup = list[list.length - 1];
    if (!lastGroup || lastGroup.label !== item.section) list.push({ label: item.section, items: [item] });
    else lastGroup.items.push(item);
    return list;
  }, []);
  return (
    <div className="profile-page">
      <p><Link href={`/app?c=${id}`}>‹ Mobilisations</Link></p>
      <header className="profile-head">
        <div className="profile-id">
          <svg className="ring" width="84" height="84" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="4" />
            <circle cx="32" cy="32" r="26" fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" strokeDasharray={ring} transform="rotate(-90 32 32)" />
            <text x="32" y="36" textAnchor="middle" fontSize="13" fontWeight="700" fill="white">{pct}%</text>
          </svg>
          <div>
            <h2>{first} <span className="surname">{last}</span></h2>
            <div className="chips">
              <span className="chip">{client}</span>
              <span className="chip">{site}</span>
              <span className="chip">{role}</span>
              <span className="chip hot">{start || "No start date"}</span>
              {roster ? <span className="chip">Roster {roster}</span> : null}
              <span className="chip">{consultant}</span>
              <span className="chip">{lead}</span>
            </div>
          </div>
        </div>
        <div className="profile-actions">
          {phone ? <a className="btn-ghost" href={`sms:${phone}`}>SMS</a> : <span className="btn-ghost">SMS</span>}
          {email ? <a className="btn-ghost" href={`mailto:${email}`}>Email</a> : <span className="btn-ghost">Email</span>}
          <form action={paused ? deployMobilisation : pauseMobilisation}>
            <input type="hidden" name="mobilisationId" value={id} />
            <button className="btn-ghost pause" type="submit">{paused ? "Resume bot" : "Pause bot"}</button>
          </form>
        </div>
      </header>
      {needLine ? (
        <div className="need-card">
          <div className="kicker">Needs you</div>
          <p>{needLine}</p>
        </div>
      ) : null}
      <div className="profile-split">
        <section>
          <nav className="profile-tabs" aria-label="Profile">
            {TABS.map((item) => (
              <button key={item} type="button" className={open === item ? "on" : ""} onClick={() => setOpen(item)}>{item}</button>
            ))}
          </nav>
          {open === "Overview" ? (
            <div className="portal-card pad">
              <p>{items.filter((item) => item.status === "done" || item.status === "na").length} of {items.length} items are finished.</p>
              <p className="meta">{notes || "No notes for Cobba Bot yet."}</p>
            </div>
          ) : null}
          {open === "Checklist" ? (
            <div>
              {groups.map((group) => (
                <section key={group.label} className="portal-card pad">
                  <h3>{group.label}</h3>
                  <ul className="check-list">
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <strong>{item.title}</strong>
                        <span className={`chip ${item.status === "needs_you" ? "needs" : item.status === "done" || item.status === "na" ? "ready" : "wait"}`}>{item.status === "na" ? "N/A" : item.status === "needs_you" ? "Needs you" : item.status === "done" ? "Done" : item.status === "queued" ? "Queued" : "Working"}</span>
                        <em>{item.note || "No note"}</em>
                        <span className="meta">{item.who} · {item.when}</span>
                        {item.takesFile && item.status !== "done" && item.status !== "na" ? <UploadForm itemId={item.id} /> : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : null}
          {open === "Documents" ? <FileList files={files} /> : null}
          {open === "Contact log" ? <ContactLog id={id} contacts={contacts} /> : null}
          {open === "Details" ? <Facts phone={phone} email={email} roster={roster} pay={pay} consultant={consultant} notes={notes} /> : null}
        </section>
        <aside>
          <section className="portal-card pad">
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
          <FileList files={files} />
          <ContactLog id={id} contacts={contacts} />
          <Facts phone={phone} email={email} roster={roster} pay={pay} consultant={consultant} notes={notes} />
        </aside>
      </div>
    </div>
  );
}

function FileList({ files }: { files: ProfileFile[] }) {
  return (
    <section className="portal-card pad">
      <h3>Documents</h3>
      {files.length === 0 ? <p>No files yet.</p> : (
        <ul className="plain-list">
          {files.map((file) => (
            <li key={file.id}><a href={`/api/documents/${file.id}`}>{file.name}</a> <span className="meta">{file.status} · expires {file.expiry}</span></li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ContactLog({ id, contacts }: { id: string; contacts: ProfileContact[] }) {
  return (
    <section className="portal-card pad">
      <h3>Contact log</h3>
      {contacts.length === 0 ? <p>No texts, emails or notes yet.</p> : (
        <ul className="plain-list">
          {contacts.map((row) => (
            <li key={row.id}><span className="meta">{row.at} · {row.label}</span><br />{row.note}</li>
          ))}
        </ul>
      )}
      <ActionForm action={logContact} submit="Add a note" className="portal-inline" buttonClass="btn">
        <input type="hidden" name="mobilisationId" value={id} />
        <label>Channel
          <select className="portal-select" name="channel" defaultValue="note">
            <option value="note">Note</option>
            <option value="sms">SMS</option>
            <option value="email">Email</option>
          </select>
        </label>
        <label>Note<textarea className="portal-field" name="note" required maxLength={240} placeholder="Add a note" /></label>
      </ActionForm>
    </section>
  );
}

function Facts({ phone, email, roster, pay, consultant, notes }: { phone: string; email: string; roster: string; pay: string; consultant: string; notes: string }) {
  return (
    <section className="portal-card pad">
      <h3>Candidate details</h3>
      <dl className="facts">
        <div><dt>Mobile</dt><dd>{phone || "—"}</dd></div>
        <div><dt>Email</dt><dd>{email || "—"}</dd></div>
        <div><dt>Roster</dt><dd>{roster || "—"}</dd></div>
        <div><dt>Pay rate</dt><dd>{pay || "—"}</dd></div>
        <div><dt>Consultant</dt><dd>{consultant || "—"}</dd></div>
      </dl>
      <p>{notes || "No notes for Cobba Bot yet."}</p>
    </section>
  );
}
