import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SECTIONS } from "@/lib/checklist/catalog";
import { visibleLines } from "@/lib/checklist/score";
import { formatDate, formatWhen, initials, percentLabel } from "@/lib/format";
import type { SampleForm, SampleReference, SampleCandidate } from "@/lib/sample/workspace";

export function CandidateDetail({
  candidate,
  references,
  mcForms,
  allRoleForms,
  packDestinationEmail,
}: {
  candidate: SampleCandidate;
  references: SampleReference[];
  mcForms: SampleForm[];
  allRoleForms: SampleForm[];
  packDestinationEmail: string;
}) {
  const lines = visibleLines(candidate.score);
  const refs = references.filter((row) => row.candidateId === candidate.id);
  const mc = mcForms.filter((row) => row.candidateId === candidate.id);
  const roles = allRoleForms.filter((row) => row.candidateId === candidate.id);

  return (
    <article className="detail">
      <Link href="/app/mobilisation" style={{ color: "#FFB68A", fontSize: 14 }}>← All mobilisations</Link>
      <header className="detail-hero" style={{ marginTop: 16, display: "grid", gap: 18 }}>
        <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <span className="initials" style={{ width: 72, height: 72, borderRadius: 22, fontSize: 24 }}>{initials(candidate.fullName)}</span>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 style={{ margin: 0, fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: "clamp(32px, 4vw, 48px)", fontWeight: 400 }}>{candidate.fullName}</h1>
            <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,.7)" }}>
              {candidate.position} · {candidate.client} · {candidate.site || "Site not set"}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className={candidate.score.redCount > 0 ? "red-count" : "red-count zero"}>{candidate.score.redCount} NO</div>
            <div style={{ marginTop: 8 }}>{percentLabel(candidate.score.pctComplete)} complete</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span className={candidate.score.ready ? "badge-ready" : "badge-not"}>{candidate.score.readyLabel}</span>
          <span className="badge-hold">{candidate.mobeStatus}</span>
          <span className="mark mark-blank">Start {formatDate(candidate.startDate)}</span>
          <span className="mark mark-blank">{candidate.consultant}</span>
          <span className="mark mark-blank">{candidate.roster || "Roster not set"}</span>
        </div>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
          <Button type="button" disabled title="Build Mobe Pack is not switched on in this build.">
            Build Mobe Pack
          </Button>
          <p style={{ margin: 0, maxWidth: 520, color: "rgba(255,255,255,.66)", fontSize: 14 }}>
            When this is on, the pack goes to {packDestinationEmail}. This build does not send email.
            {candidate.packSentAt ? ` Marked sent ${formatWhen(candidate.packSentAt)}.` : " Not sent yet."}
          </p>
        </div>
      </header>

      <section className="panel" style={{ marginTop: 16 }}>
        <p className="cb-kicker" style={{ fontSize: 12, marginBottom: 8 }}>Last contact</p>
        <h2 style={{ margin: 0, fontSize: 28, fontWeight: 500 }}>{candidate.lastCallFlag}</h2>
        <p style={{ margin: "8px 0 0", color: "rgba(255,255,255,.74)" }}>
          {formatDate(candidate.lastCallOn)} · {candidate.lastCallBy || "No caller recorded"}
        </p>
        <p style={{ margin: "8px 0 0" }}>{candidate.lastCallNote || "No note."}</p>
      </section>

      {candidate.score.redList ? (
        <section className="panel" style={{ marginTop: 16 }}>
          <p className="cb-kicker" style={{ fontSize: 12, marginBottom: 8 }}>Red list</p>
          <p style={{ margin: 0, color: "#FF5A4E" }}>{candidate.score.redList}</p>
        </section>
      ) : null}

      {SECTIONS.map((section) => {
        const sectionLines = lines.filter((line) => line.section === section.id);
        if (sectionLines.length === 0) return null;
        return (
          <section className="panel" key={section.id} style={{ marginTop: 16 }}>
            <p className="cb-kicker" style={{ fontSize: 12, marginBottom: 4 }}>{`${section.kicker} // ${section.label}`}</p>
            {sectionLines.map((line) => (
              <div className="check-line" key={line.key}>
                <span>
                  {line.label}
                  {line.staleDot ? <small style={{ display: "block", color: "#FF5A4E" }}>Stored YES, older than 30 days, so it counts as NO.</small> : null}
                </span>
                <Mark status={line.red ? "NO" : line.status} stale={line.staleDot} />
              </div>
            ))}
          </section>
        );
      })}

      <section className="panel" style={{ marginTop: 16 }}>
        <p className="cb-kicker" style={{ fontSize: 12, marginBottom: 8 }}>Tally links</p>
        <FormBlock title="MC driver checklist" forms={mc} />
        <FormBlock title="All-role checklist" forms={roles} />
        <h3 style={{ margin: "18px 0 8px", fontSize: 16 }}>Reference checks</h3>
        {refs.length === 0 ? <p style={{ color: "rgba(255,255,255,.6)" }}>No reference check linked yet.</p> : (
          <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 10 }}>
            {refs.map((row) => (
              <li key={row.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span>
                  <b>{row.refereeFullName}</b>
                  <span style={{ color: "rgba(255,255,255,.66)" }}> · {row.company || "Company not set"} · {formatWhen(row.submittedAt)}</span>
                </span>
                {row.tallyUrl ? <a href={row.tallyUrl} style={{ color: "#F26B1D" }}>Open reference form</a> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}

function FormBlock({ title, forms }: { title: string; forms: SampleForm[] }) {
  return (
    <div style={{ marginTop: 12 }}>
      <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>{title}</h3>
      {forms.length === 0 ? <p style={{ margin: 0, color: "rgba(255,255,255,.6)" }}>No form linked yet.</p> : forms.map((form) => (
        <p key={form.id} style={{ margin: "0 0 8px", display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <span>{form.fullName} · {formatWhen(form.submittedAt)} · {form.syncStatus}</span>
          <a href={form.tallyUrl} style={{ color: "#F26B1D" }}>Open form</a>
        </p>
      ))}
    </div>
  );
}

function Mark({ status, stale }: { status: "YES" | "NO" | "N/A" | null; stale: boolean }) {
  if (stale || status === "NO") return <span className="mark mark-no">{stale ? "NO · stale" : "NO"}</span>;
  if (status === "YES") return <span className="mark mark-yes">YES</span>;
  if (status === "N/A") return <span className="mark mark-na">N/A</span>;
  return <span className="mark mark-blank">To fill</span>;
}
