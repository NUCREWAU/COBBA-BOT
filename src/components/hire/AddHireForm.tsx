'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { addNewHire, type OnboardState } from '@/lib/hire/onboard-actions';

export function AddHireForm({ sites, demo = false }: { sites: { id: string; name: string }[]; demo?: boolean }) {
  const [state, action, pending] = useActionState<OnboardState, FormData>(addNewHire, {});
  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--onboard)' }}>01 · The new hire</div>
        <div className="grid g2">
          <label className="fld"><span>First name</span><input name="firstName" required maxLength={80} defaultValue={demo ? 'Alex' : undefined} /></label>
          <label className="fld"><span>Surname</span><input name="surname" required maxLength={80} defaultValue={demo ? 'Nguyen' : undefined} /></label>
        </div>
        <div className="grid g2">
          <label className="fld"><span>Mobile for SMS</span><input name="mobile" required maxLength={40} placeholder="04xx xxx xxx" defaultValue={demo ? '0400 555 666' : undefined} /></label>
          <label className="fld"><span>Email</span><input name="email" type="email" required maxLength={200} defaultValue={demo ? 'alex.nguyen@example.com' : undefined} /></label>
        </div>
      </section>
      <section className="card pad form-card">
        <div className="lab" style={{ color: 'var(--onboard)' }}>02 · Role, site and start</div>
        <div className="grid g2">
          <label className="fld"><span>Role</span><input name="role" required maxLength={100} placeholder="e.g. Site Supervisor" defaultValue={demo ? 'Site Supervisor' : undefined} /></label>
          <label className="fld"><span>Workplace</span>
            <select name="siteId" required defaultValue={demo ? sites[0]?.id : ''}>
              <option value="" disabled>Choose a saved site</option>
              {sites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
            </select>
          </label>
        </div>
        <label className="fld"><span>Start date</span><input name="startDate" required inputMode="numeric" placeholder="DD/MM/YYYY" defaultValue={demo ? '11/01/2027' : undefined} /></label>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>Cobba contacts the new hire by SMS and email only.</p>
      </section>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <Link href="/portal/onboard" className="btn ghost">Cancel</Link>
        <button type="submit" className="btn primary" disabled={pending}>{pending ? 'Adding…' : 'Add a new hire →'}</button>
      </div>
    </form>
  );
}
