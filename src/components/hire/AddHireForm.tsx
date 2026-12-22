'use client';

import { useActionState, useState } from 'react';
import { addNewHire, type OnboardState } from '@/lib/hire/onboard-actions';
import { JOBADDER_WORK_TYPES, type JobAdderWorkTypeKey } from '@/lib/hire/jobadder-fields';

const WORK_TYPES = ['permanent', 'casual'] as const satisfies readonly JobAdderWorkTypeKey[];
const ACCEPT = '.pdf,.docx,.doc,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function AddHireForm({ sites, templates, demo = false }: { sites: { id: string; name: string }[]; templates: { id: string; name: string }[]; demo?: boolean }) {
  const [state, action, pending] = useActionState<OnboardState, FormData>(addNewHire, {});
  const [firstName, setFirstName] = useState(demo ? 'Alex' : '');
  const [surname, setSurname] = useState(demo ? 'Nguyen' : '');
  const [mobile, setMobile] = useState(demo ? '0400 555 666' : '');
  const [email, setEmail] = useState(demo ? 'alex.nguyen@example.com' : '');
  const [uploadId, setUploadId] = useState('');
  const [fileName, setFileName] = useState('');
  const [parseNote, setParseNote] = useState('');
  const [parseError, setParseError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);

  async function readCv(file: File) {
    setParseError('');
    setParseNote('Reading the CV…');
    setReading(true);
    const body = new FormData();
    body.set('file', file);
    const response = await fetch('/api/portal/onboard/parse-cv', { method: 'POST', body });
    const payload = await response.json().catch(() => ({})) as { error?: string; firstName?: string; lastName?: string; mobile?: string; email?: string; uploadId?: string; fileName?: string };
    setReading(false);
    if (!response.ok) {
      setParseNote('');
      setParseError(payload.error || 'The CV could not be read.');
      return;
    }
    setFirstName(payload.firstName ?? '');
    setSurname(payload.lastName ?? '');
    setMobile(payload.mobile ?? '');
    setEmail(payload.email ?? '');
    setUploadId(payload.uploadId ?? '');
    setFileName(payload.fileName || file.name);
    const found = [payload.firstName, payload.lastName, payload.mobile, payload.email].filter(Boolean).length;
    setParseNote(found ? 'Details from the CV are filled in. Add anything that was left blank.' : 'No name, mobile or email was found. Enter the details below.');
  }

  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--onboard)' }}>01 · The person</div>
        <label
          className={dragging ? 'drop-zone cv-drop on' : 'drop-zone cv-drop'}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files[0];
            if (file) void readCv(file);
          }}
        >
          <b>Drop a CV / resume here</b>
          <span>or click to browse a PDF, DOCX or DOC file</span>
          {fileName && <span className="file-chip">{fileName}</span>}
          <input
            type="file"
            accept={ACCEPT}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void readCv(file);
            }}
          />
        </label>
        {reading && <p className="setup-copy">Reading the CV…</p>}
        {parseNote && !reading && <p className="setup-copy">{parseNote}</p>}
        {parseError && <div className="banner err" role="alert">{parseError}</div>}
        <input type="hidden" name="cvUploadId" value={uploadId} />
        <div className="grid g2">
          <label className="fld"><span>First name</span><input name="firstName" required maxLength={80} value={firstName} onChange={(event) => setFirstName(event.target.value)} /></label>
          <label className="fld"><span>Last name</span><input name="surname" required maxLength={80} value={surname} onChange={(event) => setSurname(event.target.value)} /></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Mobile</span><input name="mobile" required maxLength={40} placeholder="04xx xxx xxx" value={mobile} onChange={(event) => setMobile(event.target.value)} /></label>
          <label className="fld"><span>Email</span><input name="email" type="email" required maxLength={200} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        </div>
      </section>
      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--onboard)' }}>02 · The job</div>
        <div className="grid g2">
          <label className="fld"><span>Position</span><input name="role" required maxLength={100} placeholder="e.g. Site Supervisor" defaultValue={demo ? 'Site Supervisor' : undefined} /></label>
          <label className="fld"><span>Work type</span>
            <select name="workType" required defaultValue="permanent">
              {WORK_TYPES.map((key) => <option key={key} value={key}>{JOBADDER_WORK_TYPES[key].label}</option>)}
            </select>
          </label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Start date</span><input name="startDate" required inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue={demo ? '11/01/2027' : undefined} /></label>
          <label className="fld"><span>Workplace</span>
            <select name="siteId" required defaultValue={demo ? sites[0]?.id : ''}>
              <option value="" disabled>Choose a saved site</option>
              {sites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
            </select>
          </label>
        </div>
        <label className="fld"><span>Roster</span><input name="roster" maxLength={80} placeholder="e.g. 2:1 FIFO" defaultValue={demo ? '2:1 FIFO' : undefined} /></label>
      </section>
      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--onboard)' }}>03 · Template</div>
        <label className="fld"><span>Template</span>
          <select name="templateId" required defaultValue={templates[0]?.id ?? ''}>
            <option value="" disabled>Choose a template</option>
            {templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
          </select>
        </label>
        <button type="submit" className="btn primary" disabled={pending || templates.length === 0} style={{ alignSelf: 'flex-start' }}>{pending ? 'Deploying…' : 'Deploy'}</button>
      </section>
    </form>
  );
}
