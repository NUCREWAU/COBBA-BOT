'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { duplicateTemplate, saveTemplateBuilder } from '@/lib/hire/onboard-actions';
import { DEFAULT_DOC_NAMING, composeTemplateName, sectionLabel, type OnboardTemplate, type TemplateForm, type TemplateFormField, type TemplateItem, type TemplateSection } from '@/lib/hire/onboard-catalog';

const SCAN_STEPS = ['Reading document structure', 'Detecting fillable fields', 'Checking wet-ink signature requirements'];

function cloneTemplate(template: OnboardTemplate): OnboardTemplate {
  return JSON.parse(JSON.stringify(template)) as OnboardTemplate;
}

export function TemplateBuilder({ template, canEdit }: { template: OnboardTemplate; canEdit: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState(() => cloneTemplate(template));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState<{ section: number; itemId: string } | null>(null);
  const [scan, setScan] = useState<{ section: number; itemId: string; step: number } | null>(null);
  const [preview, setPreview] = useState<{ section: number; itemId: string; fileName: string; mode: 'esign' | 'wet-ink'; fields: TemplateFormField[] } | null>(null);
  const title = useMemo(() => composeTemplateName(draft.client ?? '', draft.site ?? '', draft.role ?? '') || draft.name, [draft]);

  function update(next: OnboardTemplate) {
    setDraft(next);
    setNote('');
  }

  function patchSection(sectionNumber: number, patch: (section: TemplateSection) => TemplateSection) {
    update({ ...draft, sections: draft.sections.map((section) => section.n === sectionNumber ? patch(section) : section) });
  }

  function moveItem(sectionNumber: number, itemId: string, direction: -1 | 1) {
    patchSection(sectionNumber, (section) => {
      const items = [...section.items];
      const index = items.findIndex((item) => item.id === itemId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= items.length) return section;
      const [row] = items.splice(index, 1);
      items.splice(target, 0, row);
      return { ...section, items };
    });
  }

  function dropItem(sectionNumber: number, targetId: string) {
    if (!drag || drag.section !== sectionNumber || drag.itemId === targetId) return;
    patchSection(sectionNumber, (section) => {
      const items = [...section.items];
      const from = items.findIndex((item) => item.id === drag.itemId);
      const to = items.findIndex((item) => item.id === targetId);
      if (from < 0 || to < 0) return section;
      const [row] = items.splice(from, 1);
      items.splice(to, 0, row);
      return { ...section, items };
    });
    setDrag(null);
  }

  async function save() {
    setBusy(true);
    setError('');
    const result = await saveTemplateBuilder(JSON.stringify({ ...draft, name: title }));
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setNote(`Saved ${result.name}.`);
    router.refresh();
  }

  async function scanFile(sectionNumber: number, itemId: string, file: File) {
    setError('');
    setScan({ section: sectionNumber, itemId, step: 0 });
    const timer = window.setInterval(() => {
      setScan((current) => current ? { ...current, step: Math.min(current.step + 1, SCAN_STEPS.length - 1) } : current);
    }, 700);
    const body = new FormData();
    body.set('templateId', draft.id);
    body.set('itemId', itemId);
    body.set('file', file);
    const response = await fetch('/api/portal/onboard/template-form', { method: 'POST', body });
    const payload = await response.json().catch(() => ({})) as { error?: string; fileName?: string; mode?: 'esign' | 'wet-ink'; fields?: TemplateFormField[] };
    window.clearInterval(timer);
    setScan(null);
    if (!response.ok || !payload.fields) {
      setError(payload.error || 'The form could not be scanned.');
      return;
    }
    setPreview({ section: sectionNumber, itemId, fileName: payload.fileName || file.name, mode: payload.mode || 'esign', fields: payload.fields });
  }

  function savePreview() {
    if (!preview) return;
    const form: TemplateForm = {
      fileName: preview.fileName,
      mode: preview.mode,
      fields: preview.fields,
      savedAt: new Date().toISOString(),
    };
    patchSection(preview.section, (section) => ({
      ...section,
      items: section.items.map((item) => item.id === preview.itemId ? { ...item, title: item.title || preview.fileName, form } : item),
    }));
    setPreview(null);
    setNote(preview.mode === 'wet-ink' ? 'Wet-ink form saved on this template.' : 'E-sign template saved on this template.');
  }

  return (
    <div className="tpl-builder">
      <section className="card pad tpl-head">
        <div className="grid g3e">
          <label className="fld"><span>Client</span><input value={draft.client ?? ''} disabled={!canEdit} onChange={(event) => update({ ...draft, client: event.target.value })} /></label>
          <label className="fld"><span>Site</span><input value={draft.site ?? ''} disabled={!canEdit} onChange={(event) => update({ ...draft, site: event.target.value })} /></label>
          <label className="fld"><span>Role</span><input value={draft.role ?? ''} disabled={!canEdit} onChange={(event) => update({ ...draft, role: event.target.value })} /></label>
        </div>
        <p className="tpl-composed">{title}</p>
        <label className="fld">
          <span>Document Naming Convention</span>
          <input
            value={draft.documentNaming ?? DEFAULT_DOC_NAMING}
            placeholder="SURNAME, Firstname - Item Title"
            disabled={!canEdit}
            onChange={(event) => update({ ...draft, documentNaming: event.target.value })}
          />
        </label>
        <p className="setup-copy">Example: SMITH, John - Driver&apos;s Licence.pdf. At 100%, COBBA BOT automatically PDFs each document, crops front and back copies cleanly to the NUCREW standard, names every file with this convention, and zips the Mobe Pack ready to download next to the candidate&apos;s name.</p>
        <div className="lab">Site supervisors (optional)</div>
        <p className="setup-copy">Leave these blank to use the Customer Set-up defaults. When filled, a Cobba Pay quote for this site pre-fills these supervisors.</p>
        {([1, 2] as const).map((slot) => {
          const key = slot === 1 ? 'supervisor1' : 'supervisor2';
          const contact = draft[key] ?? { name: '', position: '', mobile: '', email: '' };
          return (
            <div key={key} className="grid g4">
              <label className="fld"><span>Supervisor {slot} full name</span><input value={contact.name} disabled={!canEdit} onChange={(event) => update({ ...draft, [key]: { ...contact, name: event.target.value } })} /></label>
              <label className="fld"><span>Position</span><input value={contact.position} disabled={!canEdit} onChange={(event) => update({ ...draft, [key]: { ...contact, position: event.target.value } })} /></label>
              <label className="fld"><span>Mobile</span><input value={contact.mobile} disabled={!canEdit} onChange={(event) => update({ ...draft, [key]: { ...contact, mobile: event.target.value } })} /></label>
              <label className="fld"><span>Email</span><input value={contact.email} disabled={!canEdit} onChange={(event) => update({ ...draft, [key]: { ...contact, email: event.target.value } })} /></label>
            </div>
          );
        })}
        <div className="tpl-chase">
          <b>Missing or expired document chase</b>
          <p>Once deployed, if a candidate submits their registration form missing a required document or with an expired certificate, COBBA BOT sends an individual SMS and email with their direct upload link. Example: “Hey John, just noticed your Fatigue Management cert is outside of 2 years — please upload a current copy using this link when you get a chance.” SMS and email only.</p>
        </div>
        {error && <div className="banner err" role="alert">{error}</div>}
        {note && <div className="banner ok">{note}</div>}
        <div className="setup-actions">
          {canEdit && <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save template'}</button>}
          <form action={duplicateTemplate}>
            <input type="hidden" name="templateId" value={draft.id} />
            <button type="submit" className="btn ghost">Duplicate template</button>
          </form>
        </div>
      </section>

      {draft.sections.map((section) => (
        <section key={section.n} className="card pad tpl-section">
          <label className="tpl-heading">
            <span>{section.n}.</span>
            <input
              value={section.title}
              disabled={!canEdit}
              aria-label={`Section ${section.n} heading`}
              onChange={(event) => patchSection(section.n, (current) => ({ ...current, title: event.target.value.slice(0, 80) }))}
            />
          </label>
          {section.items.filter((item) => !item.hidden).map((item) => (
            <TemplateCell
              key={item.id}
              item={item}
              canEdit={canEdit}
              scanning={scan?.itemId === item.id ? SCAN_STEPS[scan.step] : ''}
              onTitle={(titleValue) => patchSection(section.n, (current) => ({ ...current, items: current.items.map((row) => row.id === item.id ? { ...row, title: titleValue } : row) }))}
              onToggle={() => patchSection(section.n, (current) => ({ ...current, items: current.items.map((row) => row.id === item.id ? { ...row, candidateForm: row.candidateForm === false } : row) }))}
              onHide={() => patchSection(section.n, (current) => ({ ...current, items: current.items.map((row) => row.id === item.id ? { ...row, hidden: true } : row) }))}
              onMove={(direction) => moveItem(section.n, item.id, direction)}
              onDragStart={() => setDrag({ section: section.n, itemId: item.id })}
              onDrop={() => dropItem(section.n, item.id)}
              onFile={(file) => void scanFile(section.n, item.id, file)}
            />
          ))}
          {section.items.some((item) => item.hidden) && (
            <div className="tpl-hidden">
              {section.items.filter((item) => item.hidden).map((item) => (
                <button key={item.id} type="button" className="btn ghost" disabled={!canEdit} onClick={() => patchSection(section.n, (current) => ({ ...current, items: current.items.map((row) => row.id === item.id ? { ...row, hidden: false } : row) }))}>
                  Restore {item.title}
                </button>
              ))}
            </div>
          )}
          {canEdit && (
            <button
              type="button"
              className="tpl-add"
              onClick={() => patchSection(section.n, (current) => ({
                ...current,
                items: [...current.items, { id: `s${current.n}i${crypto.randomUUID().slice(0, 6)}`, title: 'New checklist item', hidden: false, candidateForm: true, form: null }],
              }))}
            >
              +
            </button>
          )}
          <FormDrop
            label={section.n === 3 ? 'Drop a PDF or DOCX client site form into 3. CLIENT SITE FORMS' : `Attach a form to ${sectionLabel(section)}`}
            disabled={!canEdit}
            onFile={(file) => {
              const target = section.items.find((item) => !item.hidden) ?? null;
              if (!target) {
                const id = `s${section.n}i${crypto.randomUUID().slice(0, 6)}`;
                patchSection(section.n, (current) => ({ ...current, items: [...current.items, { id, title: file.name.replace(/\.(pdf|docx)$/i, ''), hidden: false, candidateForm: true, form: null }] }));
                void scanFile(section.n, id, file);
                return;
              }
              const empty = section.items.find((item) => !item.hidden && !item.form);
              void scanFile(section.n, empty?.id ?? target.id, file);
            }}
          />
        </section>
      ))}

      {preview && (
        <div className="modal-back" role="presentation" onClick={() => setPreview(null)}>
          <div className="modal setup-modal" role="dialog" aria-modal="true" aria-labelledby="scan-title" onClick={(event) => event.stopPropagation()}>
            <div className="doc-head">
              <h2 id="scan-title">{preview.mode === 'wet-ink' ? 'Wet-Ink form' : 'E-Sign template'}</h2>
              <button type="button" className="btn ghost" onClick={() => setPreview(null)}>Close</button>
            </div>
            <p className="setup-copy">{preview.fileName}</p>
            <div className="setup-actions">
              <button type="button" className={preview.mode === 'esign' ? 'btn orange' : 'btn ghost'} onClick={() => setPreview({ ...preview, mode: 'esign' })}>E-Sign</button>
              <button type="button" className={preview.mode === 'wet-ink' ? 'btn orange' : 'btn ghost'} onClick={() => setPreview({ ...preview, mode: 'wet-ink' })}>Wet-Ink</button>
            </div>
            {preview.mode === 'wet-ink' ? (
              <p className="setup-copy">Wet-Ink · Download → Complete → Upload. Candidates download the form, print and sign it, then upload it back.</p>
            ) : (
              <div className="tpl-fields">
                {preview.fields.map((field) => (
                  <label key={field.id} className="tpl-field">
                    <input
                      type="checkbox"
                      checked={field.enabled}
                      onChange={(event) => setPreview({ ...preview, fields: preview.fields.map((row) => row.id === field.id ? { ...row, enabled: event.target.checked } : row) })}
                    />
                    <input
                      value={field.label}
                      onChange={(event) => setPreview({ ...preview, fields: preview.fields.map((row) => row.id === field.id ? { ...row, label: event.target.value } : row) })}
                    />
                  </label>
                ))}
              </div>
            )}
            <button type="button" className="btn orange" onClick={savePreview}>{preview.mode === 'wet-ink' ? 'Save Wet-Ink form' : 'Save E-Sign Template'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function TemplateCell(props: {
  item: TemplateItem;
  canEdit: boolean;
  scanning: string;
  onTitle: (value: string) => void;
  onToggle: () => void;
  onHide: () => void;
  onMove: (direction: -1 | 1) => void;
  onDragStart: () => void;
  onDrop: () => void;
  onFile: (file: File) => void;
}) {
  const on = props.item.candidateForm !== false;
  return (
    <div className="tpl-cell" onDragOver={(event) => event.preventDefault()} onDrop={props.onDrop}>
      <button type="button" className="tpl-handle" draggable={props.canEdit} onDragStart={props.onDragStart} aria-label="Drag to reorder">⋮⋮</button>
      <div className="tpl-move">
        <button type="button" disabled={!props.canEdit} onClick={() => props.onMove(-1)} aria-label="Move up">↑</button>
        <button type="button" disabled={!props.canEdit} onClick={() => props.onMove(1)} aria-label="Move down">↓</button>
      </div>
      <div className="grow">
        <input value={props.item.title} disabled={!props.canEdit} maxLength={160} onChange={(event) => props.onTitle(event.target.value)} />
        {props.item.form && <small>{props.item.form.mode === 'wet-ink' ? 'Wet-Ink · Download → Complete → Upload' : `E-sign · ${props.item.form.fileName}`}</small>}
        {props.scanning && <small className="tpl-scan">{props.scanning}</small>}
        <FormDrop label="Drop form" disabled={!props.canEdit} compact onFile={props.onFile} />
      </div>
      <button type="button" className={on ? 'tpl-switch on' : 'tpl-switch'} disabled={!props.canEdit} aria-pressed={on} onClick={props.onToggle}>{on ? 'ON' : 'OFF'}</button>
      <button type="button" className="tpl-remove" disabled={!props.canEdit} onClick={props.onHide} aria-label={`Remove ${props.item.title}`}>−</button>
    </div>
  );
}

function FormDrop({ label, disabled, compact, onFile }: { label: string; disabled: boolean; compact?: boolean; onFile: (file: File) => void }) {
  return (
    <label
      className={compact ? 'tpl-drop compact' : 'tpl-drop'}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file && !disabled) onFile(file);
      }}
    >
      <span>{label}</span>
      <input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" disabled={disabled} onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) onFile(file);
        event.target.value = '';
      }} />
    </label>
  );
}
