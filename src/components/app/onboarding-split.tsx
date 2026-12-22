import Link from "next/link";
import { MobilisationSheet } from "@/components/app/sheet";
import { personName, readiness, type OnboardingListRow, type OnboardingSheetData } from "@/lib/platform/onboarding-view";

function badge(state: string, percent: number) {
  if (state === "archived") return "ARCHIVED";
  if (state === "paused") return "PAUSED";
  if (state === "complete" || percent === 100) return "PACK READY";
  if (state === "running") return "DEPLOYED";
  return "NOT DEPLOYED";
}

export function OnboardingSplit({
  rows,
  selectedId,
  sheet,
  staff,
  notice,
  basePath,
}: {
  rows: OnboardingListRow[];
  selectedId: string;
  sheet: OnboardingSheetData | null;
  staff: boolean;
  notice: boolean;
  basePath: string;
}) {
  return (
    <section className="onboard-split">
      <aside className="onboard-list" aria-label="Onboardings">
        <p className="sheet-kicker">Onboarding</p>
        <h1 className="desk-title">Who is mobilising</h1>
        {rows.length === 0 ? (
          <p className="empty-state">
            No one is in onboarding yet.
            {staff ? (
              <>
                {" "}
                <Link href="/app/people">Add New Hire</Link> after you have a template.
              </>
            ) : null}
          </p>
        ) : null}
        <div className="onboard-scroll">
          {rows.map((row) => {
            const percent = readiness(row);
            const on = row.id === selectedId;
            return (
              <Link
                key={row.id}
                href={`${basePath}/${row.id}`}
                className={on ? "onboard-row is-on" : "onboard-row"}
                aria-current={on ? "page" : undefined}
              >
                <strong>{personName(row.candidates)}</strong>
                <span>{row.client_name || "Client"} · {row.site_name || "Site"}</span>
                <span>{row.role_name || "Role"}</span>
                <span>{row.start_on ? `Starts ${row.start_on}` : "Start date not set"}</span>
                <span className="onboard-meter" aria-hidden="true"><i style={{ width: `${percent}%` }} /></span>
                <em>{percent}% · {badge(row.run_state, percent)}</em>
              </Link>
            );
          })}
        </div>
      </aside>
      <div className="onboard-window">
        {notice ? <p className="form-note">That change could not be saved.</p> : null}
        {sheet ? (
          <MobilisationSheet
            mobilisationId={sheet.id}
            person={sheet.person}
            clientName={sheet.clientName}
            siteName={sheet.siteName}
            roleName={sheet.roleName}
            startOn={sheet.startOn}
            runState={sheet.runState}
            items={sheet.items}
            documents={sheet.documents}
            requests={sheet.requests}
            packId={sheet.packId}
            packEmail={sheet.packEmail}
            packSent={sheet.packSent}
            staff={staff}
            passNote={sheet.passNote}
            timeline={sheet.timeline}
            references={sheet.references}
            checklistHref={sheet.checklistHref}
          />
        ) : (
          <p className="empty-state">Choose a person on the left to open their onboarding.</p>
        )}
      </div>
    </section>
  );
}
