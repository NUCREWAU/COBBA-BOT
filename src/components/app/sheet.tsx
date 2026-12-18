import { DeskPulse } from "@/components/app/desk-pulse";
import { ActionForm } from "@/components/app/action-form";
import { PageEditor } from "@/components/app/page-editor";
import { UploadForm } from "@/components/app/upload-form";
import { itemTakesFile } from "@/lib/engine/plan";
import { grokConfigured } from "@/lib/engine/nate";
import { mailConfigured } from "@/lib/integrations/mail";
import { smsConfigured } from "@/lib/integrations/sms";
import { archiveMobilisation, buildPack, deployMobilisation, pauseMobilisation, requestSignature, savePartnerRequest, sendPack, setItemStatus, toggleOnboardingItem } from "@/lib/platform/actions";
import { boardFromItems, type ChecklistItem } from "@/lib/platform/progress";

type Doc = { id: string; mobilisation_item_id: string; file_name: string; check_status: string };
type RequestRow = { mobilisation_item_id: string; kind: string; status: string; detail: string | null; created_at: string };
type TimelineEvent = { id: string; at: string; detail: string };
type ReferenceRow = { id: string; name: string; state: string; href?: string };
type RunState = "draft" | "running" | "paused" | "archived" | "complete";

function checkLabel(status: string) {
  if (status === "accepted") return "Check accepted";
  if (status === "flagged") return "Check flagged";
  return "Stored";
}

function scoreLabel(state: RunState, percent: number) {
  if (state === "complete" || percent === 100) return "PACK READY";
  if (state === "paused") return "PAUSED";
  if (state === "archived") return "ARCHIVED";
  if (state === "running") return "DEPLOYED";
  return "NOT DEPLOYED";
}

function StatusToggle({ item }: { item: ChecklistItem }) {
  if (item.status === "needs_you") return <span className="needs-flag">Needs you</span>;
  const sent = Boolean(item.sent_at) || item.status === "sent" || item.status === "viewed" || item.status === "done";
  const viewed = Boolean(item.viewed_at) || item.status === "viewed" || item.status === "done";
  const spinning = item.status === "in_progress";
  const done = item.status === "done";
  return (
    <div className={`status-toggle${done ? " is-done" : ""}`} aria-label={done ? "Done" : spinning ? "In progress" : viewed ? "Viewed" : sent ? "Sent" : "Queued"}>
      <span className={sent ? "is-on" : ""}>Sent</span>
      <span className={viewed ? "is-on" : ""}>Viewed</span>
      <span className={spinning || done ? "is-on" : ""}>
        {spinning ? <i className="spin" aria-hidden="true" /> : null}
        {done ? "Done" : "In progress"}
      </span>
    </div>
  );
}

export function MobilisationSheet({
  mobilisationId,
  person,
  clientName,
  siteName,
  roleName,
  startOn,
  runState,
  items,
  documents,
  requests,
  packId,
  packEmail,
  packSent,
  staff,
  passNote,
  timeline,
  references,
  checklistHref,
}: {
  mobilisationId: string;
  person: string;
  clientName: string;
  siteName: string;
  roleName: string;
  startOn: string | null;
  runState: RunState;
  items: ChecklistItem[];
  documents: Doc[];
  requests: RequestRow[];
  packId: string | null;
  packEmail: string;
  packSent: boolean;
  staff: boolean;
  passNote: string;
  timeline: TimelineEvent[];
  references: ReferenceRow[];
  checklistHref: string;
}) {
  const board = boardFromItems(items);
  const channelsReady = mailConfigured() || smsConfigured();
  const stateClass = runState === "paused" ? "is-paused" : runState === "archived" ? "is-archived" : "is-live";
  return (
    <article className={`sheet engine ${stateClass}`}>
      <header className="sheet-head">
        <div>
          <p className="sheet-kicker">{clientName || "Client"} · {siteName || "Site"}</p>
          <h1>{person || "Person"}</h1>
          <p>{roleName || "Role"}{startOn ? ` · Starts ${startOn}` : ""}</p>
        </div>
        <div className="sheet-score">
          <DeskPulse active={runState === "running"} />
          <strong>{board.percent}%</strong>
          <span>{scoreLabel(runState, board.percent)}</span>
        </div>
      </header>
      {staff ? (
        <div className="life-controls">
          <form action={deployMobilisation}>
            <input type="hidden" name="mobilisationId" value={mobilisationId} />
            <button className={runState === "running" ? "is-on" : ""} type="submit" disabled={runState === "running"}>Deploy</button>
          </form>
          <form action={pauseMobilisation}>
            <input type="hidden" name="mobilisationId" value={mobilisationId} />
            <button className={runState === "paused" ? "is-on pause" : "pause"} type="submit" disabled={runState !== "running"}>Pause</button>
          </form>
          <form action={archiveMobilisation}>
            <input type="hidden" name="mobilisationId" value={mobilisationId} />
            <button className={runState === "archived" ? "is-on archive" : "archive"} type="submit" disabled={runState === "archived"}>Archive</button>
          </form>
        </div>
      ) : null}
      <p className="life-note">Deploy starts the bot from this Client, Site and Role checklist and opens the live form. A stage 1 contract asks the candidate to sign first. The rest of the checklist and reference checks open once it is signed. Pause holds it without losing progress. Archive sets it aside and keeps the history.</p>
      {runState === "paused" ? <p className="engine-banner paused">Paused. The bot has stopped. Nothing is deleted, and Deploy picks up from here.</p> : null}
      {runState === "archived" ? <p className="engine-banner archived">Archived. This onboarding is set aside. The candidate, checklist and files stay here for later.</p> : null}
      {runState === "running" && !channelsReady ? <p className="engine-banner">Text and email are not connected. Each would-be send is on the timeline, and the checklist link on this page keeps the onboarding moving.</p> : null}
      <p className="life-note">{grokConfigured() ? "Grok writes the texts when it answers. If it does not, Cobba Bot sends the standard line and keeps going." : "Cobba Bot sends the standard line and keeps going. Grok can take over the wording when it is connected."}</p>
      {passNote ? <p className="engine-banner">{passNote}</p> : null}
      {staff && checklistHref ? <p><a href={checklistHref}>Open the candidate checklist</a></p> : null}
      <h2>Automatic steps</h2>
      {timeline.length === 0 ? <p className="form-note">Nothing has run yet. Deploy starts the timeline.</p> : null}
      {timeline.length > 0 ? (
        <ol className="timeline">
          {timeline.map((event) => (
            <li key={event.id}>
              <time dateTime={event.at}>
                {new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Perth", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(event.at))}
              </time>
              <span>{event.detail}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {references.length > 0 ? (
        <ul className="data-list">
          {references.map((row) => (
            <li key={row.id}>
              {row.name} · {row.state}
              {row.href ? <> · <a href={row.href}>Open the reference form</a></> : null}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="sheet-bar" aria-hidden="true">
        <span style={{ width: `${board.percent}%` }} />
      </div>
      {board.total === 0 ? <p className="empty-state">This onboarding has no checklist yet.</p> : null}
      {board.needsYou.length > 0 ? <p className="needs-flag">A person needs to step in: {board.needsYou.map((item) => item.title).join(", ")}</p> : null}
      <ul className="engine-list">
        {items
          .slice()
          .sort((a, b) => a.section_order - b.section_order || a.item_order - b.item_order)
          .map((item) => {
            const files = documents.filter((doc) => doc.mobilisation_item_id === item.id);
            const notes = requests.filter((row) => row.mobilisation_item_id === item.id);
            return (
              <li key={item.id} className={`${item.status === "in_progress" ? "engine-row is-working" : "engine-row"}${item.enabled === false ? " is-off" : ""}`}>
                <div>
                  <span className="sheet-kicker">{item.section_label}</span>
                  <strong>{item.title}</strong>
                </div>
                {staff ? (
                  <form action={toggleOnboardingItem}>
                    <input type="hidden" name="mobilisationId" value={mobilisationId} />
                    <input type="hidden" name="itemId" value={item.id} />
                    <button className={item.enabled === false ? "item-toggle is-off" : "item-toggle"} type="submit">
                      {item.enabled === false ? "Off" : "On"}
                    </button>
                  </form>
                ) : null}
                <StatusToggle item={item} />
                {files.length > 0 ? (
                  <ul className="file-list">
                    {files.map((file) => (
                      <li key={file.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="page-preview" src={`/api/documents/${file.id}/preview`} alt="" />
                        <a href={`/api/documents/${file.id}`}>{file.file_name}</a>
                        <span>{checkLabel(file.check_status)}</span>
                        {staff ? <PageEditor documentId={file.id} /> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {notes.map((note, index) => (
                  <p key={`${note.created_at}-${index}`} className="form-note">
                    {note.kind === "medical" ? "Medical" : "Background"} · {note.status === "result" ? "Result" : "Requested"}
                    {note.detail ? ` · ${note.detail}` : ""}
                  </p>
                ))}
                {itemTakesFile(item) && item.status !== "done" ? <UploadForm itemId={item.id} /> : null}
                {staff && (item.kind === "medical" || item.kind === "background") ? (
                  <ActionForm action={savePartnerRequest} submit="Save result">
                    <input type="hidden" name="mobilisationId" value={mobilisationId} />
                    <input type="hidden" name="itemId" value={item.id} />
                    <input type="hidden" name="kind" value={item.kind} />
                    <input type="hidden" name="status" value="result" />
                    <label htmlFor={`detail-${item.id}`}>Result note</label>
                    <input id={`detail-${item.id}`} name="detail" maxLength={240} placeholder="Short note, no document contents" />
                  </ActionForm>
                ) : null}
                {staff && item.kind === "contract" ? (
                  <ActionForm action={requestSignature} submit="Send for signing">
                    <input type="hidden" name="mobilisationId" value={mobilisationId} />
                    <input type="hidden" name="itemId" value={item.id} />
                    <p className="form-note">E-sign stays off until it is connected. Until then the request is written on the timeline, and a signed file still finishes this item.</p>
                    <label htmlFor={`sign-name-${item.id}`}>Signer name</label>
                    <input id={`sign-name-${item.id}`} name="name" maxLength={120} placeholder="Signer name" />
                    <label htmlFor={`sign-email-${item.id}`}>Signer email</label>
                    <input id={`sign-email-${item.id}`} name="email" type="email" maxLength={200} placeholder="Signer email" />
                    <label htmlFor={`sign-note-${item.id}`}>Note</label>
                    <textarea id={`sign-note-${item.id}`} name="note" maxLength={2000} rows={3} placeholder="What needs a signature" />
                  </ActionForm>
                ) : null}
                {staff && item.status === "needs_you" ? (
                  <form className="row-actions" action={setItemStatus}>
                    <input type="hidden" name="mobilisationId" value={mobilisationId} />
                    <input type="hidden" name="itemId" value={item.id} />
                    <button name="status" value="done" type="submit">Mark done</button>
                    <button name="status" value="queued" type="submit">Send back to the bot</button>
                  </form>
                ) : null}
              </li>
            );
          })}
      </ul>
      <footer className="sheet-foot">
        {board.needsYou.length > 0 ? <p>The bot stopped chasing these after three nudges.</p> : <p>{runState === "running" ? "Cobba Bot is working this checklist." : "Nothing is being chased right now."}</p>}
      </footer>
      {staff ? (
        <div className="pack-actions">
          <ActionForm action={buildPack} submit="Build / Download Mobe Pack ZIP">
            <input type="hidden" name="mobilisationId" value={mobilisationId} />
          </ActionForm>
          {packId ? <p><a href={`/api/packs/${packId}`}>Download Mobe Pack ZIP</a></p> : <p className="form-note">The ZIP is ready to build once every checklist item is done. Nothing is emailed until you send it.</p>}
          {packId ? (
            <ActionForm action={sendPack} submit={packEmail ? `Send Pack to ${packEmail}` : "Send Pack"}>
              <input type="hidden" name="mobilisationId" value={mobilisationId} />
            </ActionForm>
          ) : null}
          {packSent ? <p className="form-note">Pack sent to {packEmail || "the completed-pack email"}.</p> : <p className="form-note">Send stays manual. The pack is never emailed on its own.</p>}
        </div>
      ) : null}
    </article>
  );
}
