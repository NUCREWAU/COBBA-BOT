'use client';

import { useActionState } from 'react';
import { addNewHire, type OnboardState } from '@/lib/hire/onboard-actions';
import { JOBADDER_WORK_TYPES, type JobAdderWorkTypeKey } from '@/lib/hire/jobadder-fields';

const WORK_TYPES = ['permanent', 'casual'] as const satisfies readonly JobAdderWorkTypeKey[];

export function AddHireForm({ sites, templates, demo = false }: { sites: { id: string; name: string }[]; templates: { id: string; name: string }[]; demo?: boolean }) {
  const [state, action, pending] = useActionState<OnboardState, FormData>(addNewHire, {});

  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--onboard)' }}>01 · The person</div>
        <div className="grid g2">
          <label className="fld"><span>First name</span><input name="firstName" required maxLength={80} defaultValue={demo ? 'Alex' : undefined} /></label>
          <label className="fld"><span>Last name</span><input name="surname" required maxLength={80} defaultValue={demo ? 'Nguyen' : undefined} /></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Mobile</span><input name="mobile" required maxLength={40} placeholder="04xx xxx xxx" defaultValue={demo ? '0400 555 666' : undefined} /></label>
          <label className="fld"><span>Email</span><input name="email" type="email" required maxLength={200} defaultValue={demo ? 'alex.nguyen@example.com' : undefined} /></label>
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
