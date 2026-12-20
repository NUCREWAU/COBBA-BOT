"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { UploadForm } from "@/components/app/upload-form";
import { tickPortalItem } from "@/lib/portal/actions";
import type { DeskCard } from "@/lib/portal/load";
import { formatAuStamp } from "@/lib/portal/present";

function ring(pct: number) {
  const length = 163;
  const filled = Math.max(0, Math.min(length, (pct / 100) * length));
  return `${filled} ${length}`;
}

export function Dashboard({
  cards,
  week,
  average,
  inMobe,
  needs,
  clients,
  selected,
  query,
  at,
  me,
  setup,
}: {
  cards: DeskCard[];
  week: { cleared: number; total: number; pct: number };
  average: number | null;
  inMobe: number;
  needs: number;
  clients: number;
  selected: string;
  query: string;
  at: string;
  me: string;
  setup: "open" | "templates" | "done";
}) {
  const [filter, setFilter] = useState<"all" | "needs" | "working" | "ready">("all");
  const [client, setClient] = useState("All");
  const [site, setSite] = useState("All");
  const [consultant, setConsultant] = useState("All");
  const [mine, setMine] = useState(false);
  const [open, setOpen] = useState("");
  const [needle, setNeedle] = useState(query);
  useEffect(() => setNeedle(query), [query]);
  const filtered = useMemo(() => {
    const needleText = needle.trim().toLowerCase();
    return cards.filter((card) => {
      if (filter !== "all" && card.kind !== filter) return false;
      if (client !== "All" && card.client !== client) return false;
      if (site !== "All" && card.site !== site) return false;
      if (consultant !== "All" && card.consultant !== consultant) return false;
      if (mine && me && !card.consultant.toLowerCase().includes(me.toLowerCase())) return false;
      if (!needleText) return true;
      return `${card.first} ${card.last} ${card.role} ${card.client} ${card.site}`.toLowerCase().includes(needleText);
    });
  }, [cards, filter, client, site, consultant, mine, me, needle]);
  const current = filtered.find((card) => card.id === selected) ?? filtered[0];
  const counts = {
    all: cards.length,
    needs: cards.filter((card) => card.kind === "needs").length,
    working: cards.filter((card) => card.kind === "working").length,
    ready: cards.filter((card) => card.kind === "ready").length,
  };
  const clientsList = ["All", ...new Set(cards.map((card) => card.client))];
  const sites = ["All", ...new Set(cards.map((card) => card.site))];
  const people = ["All", ...new Set(cards.map((card) => card.consultant))];
  return (
    <>
      <p className="phone-live kicker"><span className="pulse">●</span> Cobba Bot working · updated {at} AWST</p>
      {setup === "done" ? null : (
        <p className="setup-line">
          {setup === "templates" ? (
            <>Business setup is done. <Link href="/app/setup">Finish a template</Link> and new hires can be deployed.</>
          ) : (
            <>Setup is still open. <Link href="/app/setup/business">Business setup</Link> then <Link href="/app/setup">Templates</Link>.</>
          )}
        </p>
      )}
      <div className="stat-row">
        <div className="stat-hero">
          <div>
            <div className="kicker">Cleared this week</div>
            <b>{week.total === 0 ? "—" : week.cleared}<span> / {week.total === 0 ? "—" : week.total}</span></b>
          </div>
          <svg width="72" height="72" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(5,5,5,.18)" strokeWidth="7" />
            <circle cx="32" cy="32" r="26" fill="none" stroke="#050505" strokeWidth="7" strokeLinecap="round" strokeDasharray={ring(week.pct)} transform="rotate(-90 32 32)" />
            <text x="32" y="37" textAnchor="middle" fontSize="13" fontWeight="700" fill="#050505">{week.pct}%</text>
          </svg>
        </div>
        <article className="stat-card">
          <div><div className="kicker">In mobilisation</div><p>Across {clients} client{clients === 1 ? "" : "s"}</p></div>
          <strong>{inMobe}</strong>
        </article>
        <article className="stat-card needs">
          <div><div className="kicker">Needs you</div><p>Everything else is automatic</p></div>
          <strong>{needs}</strong>
        </article>
        <article className="stat-card stat-quiet">
          <div><div className="kicker">Avg days to mobe</div><p>Deploy to ready</p></div>
          <strong>{average === null ? "—" : average}</strong>
        </article>
      </div>
      <div className="desk-tools">
        <button className={`filter ${mine ? "on" : ""}`} type="button" onClick={() => setMine((value) => !value)}>
          {mine ? "My candidates" : "All candidates"}
        </button>
      </div>
      {cards.length === 0 ? (
        <section className="portal-card pad empty-desk">
          <p className="empty-copy">No mobilisations yet. Deploy a new hire and they land here, soonest start date first.</p>
          <Link className="btn" href="/app/people">+ New hire</Link>
        </section>
      ) : null}
      <div className={cards.length === 0 ? "desk-split is-empty" : "desk-split"}>
        <section className="portal-card list-card">
          <div className="filters">
            {(["all", "needs", "working", "ready"] as const).map((key) => (
              <button key={key} className={`filter ${filter === key ? "on" : ""}`} type="button" onClick={() => setFilter(key)}>
                {key === "all" ? "All" : key === "needs" ? "Needs you" : key === "working" ? "Working" : "Ready"} ({counts[key]})
              </button>
            ))}
          </div>
          <input className="portal-search phone-search" value={needle} placeholder="Search candidates" aria-label="Search candidates" onChange={(event) => setNeedle(event.target.value)} />
          <p className="sort-line"><span>Sorted by start date</span><span>Soonest first</span></p>
          <div className="filters desk-filters">
            <label className="drop">Consultant
              <select className="portal-select" aria-label="Consultant" value={consultant} onChange={(event) => setConsultant(event.target.value)}>{people.map((item) => <option key={item} value={item}>{item}</option>)}</select>
            </label>
            <label className="drop">Client
              <select className="portal-select" aria-label="Client" value={client} onChange={(event) => setClient(event.target.value)}>{clientsList.map((item) => <option key={item} value={item}>{item}</option>)}</select>
            </label>
            <label className="drop">Site
              <select className="portal-select" aria-label="Site" value={site} onChange={(event) => setSite(event.target.value)}>{sites.map((item) => <option key={item} value={item}>{item}</option>)}</select>
            </label>
          </div>
          <div className="scroll">
            {filtered.length === 0 && cards.length > 0 ? <p className="empty-copy">No mobilisations match that search.</p> : null}
            {filtered.map((card) => (
              <Link key={card.id} href={`/app?c=${card.id}`} className={`mob-row ${current?.id === card.id ? "on" : ""}`}>
                <span className="initials">{`${card.first[0] ?? ""}${card.last[0] ?? ""}`.toUpperCase()}</span>
                <span className="mob-copy">
                  <strong>{card.first} {card.last} <span className={`dot ${card.kind}`} /></strong>
                  <span className="meta">{card.role} · {card.client} · {card.site}</span>
                  <span className="bar"><span style={{ width: `${card.pct}%` }} /></span>
                </span>
                <span className="when">
                  <span className={card.soon ? "date-soon" : ""}>{card.startLabel}</span>
                  <span className="meta">{card.inDays}</span>
                  <span className={`pill ${card.kind}`}>{card.pill}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
        {current ? (
          <section className="portal-card detail-card">
            <div className="beam" style={{ top: 0, bottom: "auto" }} />
            <div className="scroll detail-scroll">
              <Link className="back-link" href="/app">← Back to mobilisations</Link>
              <div className="detail-head">
                <div>
                  <p className={`kicker ${current.kind === "needs" ? "needs-kicker" : ""}`}><span className="pulse">●</span> {current.statusLine}</p>
                  <h2>{current.first} <span className="surname">{current.last}</span></h2>
                  <div className="chips">
                    <span className="chip">{current.client}</span>
                    <span className="chip">{current.site}</span>
                    <span className="chip">{current.role}</span>
                    <span className="chip hot">{current.startLabel} · {current.inDays}</span>
                    <span className="chip">{current.consultant}</span>
                    <span className="chip">{current.lead}</span>
                  </div>
                </div>
                <div className="pct-block">
                  <div className="pct">{current.pct}<span>%</span></div>
                  <div className="kicker">{current.kind === "ready" ? "Mobe Pack ready" : `${current.left} items left`}</div>
                  <Link className="btn-ghost open-desktop" href={`/app/mobilisation/${current.id}`}>Open full profile →</Link>
                </div>
              </div>
              <p className="contact-line">{current.contactLine}</p>
              <div className={`need-card phone-need ${current.kind === "needs" ? "" : "calm"}`}>
                <div className="kicker">Needs you</div>
                <p>{current.needLine}</p>
                {current.needAction ? <Link className="btn amber" href={`/app/mobilisation/${current.id}?tab=documents`}>{current.needAction}</Link> : null}
              </div>
              <div className="bar thick"><span className="live-bar" style={{ width: `${current.pct}%` }} /></div>
              {current.sections.map((section) => (
                <div key={`${section.order}-${section.label}`}>
                  <button className={`section-row ${open === section.label || section.now ? "open" : ""}`} type="button" onClick={() => setOpen(open === section.label ? "" : section.label)}>
                    <span className={`sec-mark ${section.state === "Needs you" ? "amber" : ""}`}>{section.state === "Done" ? "✓" : section.state === "Needs you" ? "!" : section.order + 1}</span>
                    <strong>{section.label} <em>{section.done}/{section.total}</em></strong>
                    <span className="bar"><span style={{ width: `${section.pct}%`, background: section.state === "Needs you" ? "var(--needs-you)" : undefined }} /></span>
                    <span className="pct-mini">{section.pct}%</span>
                    <span className={`chip ${section.state === "Needs you" ? "needs" : section.state === "Done" ? "ready" : section.state === "Working" ? "hot" : "wait"}`}>{section.state}</span>
                  </button>
                  {section.now ? <p className="now-line"><span className="pulse">▸</span> {section.now}</p> : null}
                  {open === section.label ? (
                    <div className="item-chips">
                      {section.items.map((item) => (
                        <div key={item.id} className="item-chip">
                          <form action={tickPortalItem} className="item-chip">
                            <input type="hidden" name="itemId" value={item.id} />
                            <input type="hidden" name="mobilisationId" value={current.id} />
                            <span>{item.mark} {item.title}</span>
                            <input name="note" defaultValue={item.note} maxLength={240} placeholder="Note" aria-label={`Note for ${item.title}`} />
                            <button name="status" value="in_progress" type="submit">Working</button>
                            <button name="status" value="done" type="submit">Done</button>
                            <button name="status" value="na" type="submit">N/A</button>
                          </form>
                          {item.takesFile && item.status !== "done" && item.status !== "na" ? <UploadForm itemId={item.id} /> : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              <div className="detail-foot">
                <div className={current.kind === "needs" ? "need-card desk-need" : "need-card desk-need calm"}>
                  <div className="kicker">Needs you</div>
                  <p>{current.needLine}</p>
                  {current.needAction ? <Link className="btn amber" href={`/app/mobilisation/${current.id}?tab=documents`}>{current.needAction}</Link> : null}
                </div>
                <div className="activity">
                  <div className="kicker">Cobba Bot activity</div>
                  {current.activity.length === 0 ? <p>No activity yet.</p> : current.activity.map((line) => (
                    <div key={`${line.at}-${line.text}`}><span>{formatAuStamp(line.at)}</span><span>{line.text}</span></div>
                  ))}
                </div>
              </div>
              <div className="phone-actions">
                {current.phone ? <a className="btn-ghost icon-btn" href={`sms:${current.phone}`}>SMS</a> : <span className="btn-ghost icon-btn">SMS</span>}
                {current.email ? <a className="btn-ghost icon-btn" href={`mailto:${current.email}`}>Email</a> : <span className="btn-ghost icon-btn">Email</span>}
                <Link className="btn" href={`/app/mobilisation/${current.id}`}>Open full profile →</Link>
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
