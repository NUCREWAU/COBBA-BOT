'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { addNewHire, type OnboardState } from '@/lib/hire/onboard-actions';
import { JOBADDER_WORK_TYPES, type JobAdderWorkTypeKey } from '@/lib/hire/jobadder-fields';

const WORK_TYPES = Object.keys(JOBADDER_WORK_TYPES) as JobAdderWorkTypeKey[];

export function AddHireForm({ sites, demo = false }: { sites: { id: string; name: string }[]; demo?: boolean }) {
  const [state, action, pending] = useActionState<OnboardState, FormData>(addNewHire, {});
  const siteName = sites[0]?.name ?? 'site';

  if (state.ok) {
    return (
      <div className="card pad banner ok added-banner" role="status">
        <div>
          <b style={{ color: 'var(--green)' }}>{state.name} added · Cobba has started the 27 items</b>
          <div style={{ color: '#bdbdbd', marginTop: 3 }}>Forms are on their way by SMS and email. You'll see progress live in Mobilising.</div>
        </div>
        <Link href="/portal/onboard/mobilising" className="btn orange">See Mobilising →</Link>
      </div>
    );
  }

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
        <div className="lab" style={{ color: 'var(--onboard)' }}>03 · What Cobba collects</div>
        <div className="collect">
          <div>Licences and tickets</div>
          <div>Identity and checks</div>
          <div>Onboarding forms</div>
          <div>Medical</div>
          <div>Client site forms</div>
          <div>Mobe Pack and final steps</div>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>Uses your saved {siteName} checklist. Change it in Customer set-up.</p>
        <button type="submit" className="btn primary" disabled={pending} style={{ alignSelf: 'flex-start' }}>{pending ? 'Adding…' : 'Add hire & start 27 items'}</button>
      </section>
    </form>
  );
}
