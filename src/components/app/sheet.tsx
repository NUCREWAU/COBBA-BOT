import { DeskPulse } from "@/components/app/desk-pulse";
import { ActionForm } from "@/components/app/action-form";
import { UploadForm } from "@/components/app/upload-form";
import { grokConfigured } from "@/lib/engine/nate";
import { mailConfigured } from "@/lib/integrations/mail";
import { smsConfigured } from "@/lib/integrations/sms";
import { archiveMobilisation, deployMobilisation, pauseMobilisation, requestSignature, savePartnerRequest, setItemStatus } from "@/lib/platform/actions";
import { boardFromItems, type ChecklistItem } from "@/lib/platform/progress";

type Doc = { id: string; mobilisation_item_id: string; file_name: string; check_status: string };
type RequestRow = { mobilisation_item_id: string; kind: string; status: string; detail: string | null; created_at: string };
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
  staff,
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
  staff: boolean;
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
      <p className="life-note">Deploy starts the bot from the current checklist. Pause holds it without losing progress. Archive sets it aside and keeps the history.</p>
      {runState === "paused" ? <p className="engine-banner paused">Paused. The bot has stopped. Nothing is deleted, and Deploy picks up from here.</p> : null}
      {runState === "archived" ? <p className="engine-banner archived">Archived. This mobilisation is set aside. The candidate, checklist and files stay here for later.</p> : null}
      {runState === "running" && !channelsReady ? <p className="engine-banner paused">The bot is deployed. Texts and email send once those keys are connected.</p> : null}
      <p className="life-note">{grokConfigured() ? "Nate drafts the texts through the Grok API. The checklist steps stay here." : "Nate is wired to the Grok API. Add the Grok key and the texts come from Grok. Until then the bot uses its own lines."}</p>
      <div className="sheet-bar" aria-hidden="true">
        <span style={{ width: `${board.percent}%` }} />
      </div>
      {board.total === 0 ? <p className="empty-state">This mobilisation has no checklist yet.</p> : null}
      {board.needsYou.length > 0 ? <p className="needs-flag">A person needs to step in: {board.needsYou.map((item) => item.title).join(", ")}</p> : null}
      <ul className="engine-list">
        {items
          .slice()
          .sort((a, b) => a.section_order - b.section_order || a.item_order - b.item_order)
          .map((item) => {
            const files = documents.filter((doc) => doc.mobilisation_item_id === item.id);
            const notes = requests.filter((row) => row.mobilisation_item_id === item.id);
            return (
              <li key={item.id} className={item.status === "in_progress" ? "engine-row is-working" : "engine-row"}>
                <div>
                  <span className="sheet-kicker">{item.section_label}</span>
                  <strong>{item.title}</strong>
                </div>
                <StatusToggle item={item} />
                {files.length > 0 ? (
                  <ul className="file-list">
                    {files.map((file) => (
                      <li key={file.id}>
                        <a href={`/api/documents/${file.id}`}>{file.file_name}</a>
                        <span>{checkLabel(file.check_status)}</span>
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
                {item.requires_document || item.kind === "document" ? <UploadForm itemId={item.id} /> : null}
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
                    <p className="form-note">E-sign stays off until it is connected. Switching it on sends the name, email and note outside Australia.</p>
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
      {packId ? <p><a href={`/api/packs/${packId}`}>Download pack</a></p> : null}
    </article>
  );
}
