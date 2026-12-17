import { ActionForm } from "@/components/app/action-form";
import { UploadForm } from "@/components/app/upload-form";
import { buildPack, requestSignature, savePartnerRequest, setItemStatus } from "@/lib/platform/actions";
import { boardFromItems, rowLabel, type ChecklistItem } from "@/lib/platform/progress";

type Doc = { id: string; mobilisation_item_id: string; file_name: string; check_status: string };
type RequestRow = { mobilisation_item_id: string; kind: string; status: string; detail: string | null; created_at: string };

function checkLabel(status: string) {
  if (status === "accepted") return "Check accepted";
  if (status === "flagged") return "Check flagged";
  return "Stored";
}

export function MobilisationSheet({
  mobilisationId,
  person,
  clientName,
  siteName,
  roleName,
  startOn,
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
  items: ChecklistItem[];
  documents: Doc[];
  requests: RequestRow[];
  packId: string | null;
  staff: boolean;
}) {
  const board = boardFromItems(items);
  return (
    <article className="sheet">
      <header className="sheet-head">
        <div>
          <p className="sheet-kicker">{clientName || "Client"} · {siteName || "Site"}</p>
          <h1>{person || "Person"}</h1>
          <p>{roleName || "Role"}{startOn ? ` · Starts ${startOn}` : ""}</p>
        </div>
        <div className="sheet-score">
          <strong>{board.percent}%</strong>
          <span>MOBE PACK READY</span>
        </div>
      </header>
      <div className="sheet-bar" aria-hidden="true">
        <span style={{ width: `${board.percent}%` }} />
      </div>
      {board.total === 0 ? <p className="empty-state">This mobilisation has no checklist yet.</p> : null}
      {board.groups.map((group) => {
        const groupDone = group.items.filter((item) => item.status === "done").length;
        const groupPercent = group.items.length === 0 ? 0 : Math.round((groupDone / group.items.length) * 100);
        const activeHere = group.items.some((item) => item.id === board.active?.id);
        return (
          <details key={`${group.order}-${group.label}`} className={activeHere ? "sheet-section is-active" : "sheet-section"} open={activeHere}>
            <summary>
              <span>{group.label}</span>
              <span className="mini-bar" aria-hidden="true"><i style={{ width: `${groupPercent}%` }} /></span>
              <span>{groupPercent}%</span>
            </summary>
            {activeHere && board.active ? (
              <p className="sheet-live">
                {board.active.actor === "person" ? "Waiting on a person" : "Cobba Bot is on"}: {board.active.title}
              </p>
            ) : null}
            <ul>
              {group.items.map((item) => {
                const files = documents.filter((doc) => doc.mobilisation_item_id === item.id);
                const notes = requests.filter((row) => row.mobilisation_item_id === item.id);
                return (
                  <li key={item.id} className={item.id === board.active?.id ? "sheet-row is-active" : "sheet-row"}>
                    <div>
                      <strong>{item.title}</strong>
                      <span>{rowLabel(item, board.active?.id ?? null)}</span>
                    </div>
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
                    {staff ? (
                      <form className="row-actions" action={setItemStatus}>
                        <input type="hidden" name="mobilisationId" value={mobilisationId} />
                        <input type="hidden" name="itemId" value={item.id} />
                        <button name="status" value="done" type="submit">Mark done</button>
                        <button name="status" value="needs_you" type="submit">Needs you</button>
                        <button name="status" value="queued" type="submit">Queue</button>
                      </form>
                    ) : null}
                    {staff && (item.kind === "medical" || item.kind === "background") ? (
                      <ActionForm action={savePartnerRequest} submit="Save request">
                        <input type="hidden" name="mobilisationId" value={mobilisationId} />
                        <input type="hidden" name="itemId" value={item.id} />
                        <input type="hidden" name="kind" value={item.kind} />
                        <label htmlFor={`status-${item.id}`}>Record</label>
                        <select id={`status-${item.id}`} name="status" defaultValue="requested">
                          <option value="requested">Requested</option>
                          <option value="result">Result recorded</option>
                        </select>
                        <label htmlFor={`detail-${item.id}`}>Short note</label>
                        <input id={`detail-${item.id}`} name="detail" maxLength={240} placeholder="Short note, no document contents" />
                      </ActionForm>
                    ) : null}
                    {staff && item.kind === "contract" ? (
                      <ActionForm action={requestSignature} submit="Send for signing">
                        <p className="form-note">E-sign stays off until it is connected. Switching it on sends the name, email and note to a service outside Australia.</p>
                        <label htmlFor={`sign-name-${item.id}`}>Signer name</label>
                        <input id={`sign-name-${item.id}`} name="name" maxLength={120} placeholder="Signer name" />
                        <label htmlFor={`sign-email-${item.id}`}>Signer email</label>
                        <input id={`sign-email-${item.id}`} name="email" type="email" maxLength={200} placeholder="Signer email" />
                        <label htmlFor={`sign-note-${item.id}`}>Note</label>
                        <textarea id={`sign-note-${item.id}`} name="note" maxLength={2000} rows={3} placeholder="What needs a signature" />
                      </ActionForm>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
      <footer className="sheet-foot">
        {board.needsYou.length > 0 ? (
          <p>Needs you: {board.needsYou.map((item) => item.title).join(", ")}</p>
        ) : (
          <p>Nothing needs you right now.</p>
        )}
      </footer>
      {staff ? (
        <ActionForm action={buildPack} submit="Build pack">
          <input type="hidden" name="mobilisationId" value={mobilisationId} />
          <label htmlFor="pack-email">Email a link (optional)</label>
          <input id="pack-email" name="email" type="email" placeholder="Email a link, not the file" />
          <p className="form-note">The zip stays in Sydney. The email, when mail is connected, only contains a sign-in link.</p>
        </ActionForm>
      ) : null}
      {packId ? <p><a href={`/api/packs/${packId}`}>Download pack</a></p> : null}
    </article>
  );
}
