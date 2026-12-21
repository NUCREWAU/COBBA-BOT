import { requireMember } from '@/lib/hire/session';
import { getSites } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { AddHireForm } from '@/components/hire/AddHireForm';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { candidateName, fmtDate } from '@/lib/hire/format';
import { deployHire } from '@/lib/hire/onboard-actions';
import { ONBOARD_ACTIONS } from '@/lib/hire/onboard-view';
import { loadOnboard, startCountdown } from '@/lib/hire/portal-state';

export const metadata = { title: 'Add a new hire' };

export default async function AddNewHirePage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const me = await requireMember();
  const { c } = await searchParams;
  const [sites, loaded] = await Promise.all([getSites(me.customerId), loadOnboard(me.customerId)]);
  const queue = [...loaded.queue].sort((a, b) => Number(b.id === c) - Number(a.id === c));

  return (
    <>
      <PageHeader product="onboard" title="Add a new hire" sub="Deploy a Cobba Hire candidate, or add someone yourself and choose a template." actions={[...ONBOARD_ACTIONS]} />
      <section className="card">
        <div className="card-h">Ready to deploy from Cobba Hire<small>{queue.length}</small></div>
        {queue.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No Cobba Hire candidates are waiting. When you click Add to Onboard, they appear here.</div>}
        {queue.map((person) => (
          <form key={person.id} action={deployHire} className="deploy-row">
            <input type="hidden" name="personId" value={person.id} />
            <div className="grow">
              <b>{candidateName(person.candidate)}</b>
              <small>{person.role} · {person.site}{person.start_date ? ` · ${fmtDate(person.start_date, me.timezone)}` : ''} · {startCountdown(person.start_date, me.timezone)}</small>
              <span className="pill blue">From Cobba Hire</span>
            </div>
            <label className="fld">
              <span>Template</span>
              <select name="templateId" required defaultValue={loaded.templates[0]?.id ?? ''}>
                {loaded.templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
              </select>
            </label>
            <button type="submit" className="btn primary">Deploy</button>
          </form>
        ))}
      </section>
      <div>
        <div className="lab" style={{ color: 'var(--onboard)', marginBottom: 10 }}>Add a new hire manually</div>
        <AddHireForm sites={sites} templates={loaded.templates.map((template) => ({ id: template.id, name: template.name }))} demo={hireDemoEnabled()} />
      </div>
    </>
  );
}
