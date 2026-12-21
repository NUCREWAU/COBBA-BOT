import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { Stats } from '@/components/hire/Stats';
import { candidateName, fmtDate } from '@/lib/hire/format';
import { ONBOARD_ACTIONS } from '@/lib/hire/onboard-view';
import { loadOnboard, startCountdown } from '@/lib/hire/portal-state';

export const metadata = { title: 'Onboard overview' };

export default async function OnboardOverview() {
  const me = await requireMember();
  const { queue, mobilising } = await loadOnboard(me.customerId);
  const people = [...queue, ...mobilising];
  const fromHire = people.filter((person) => person.source === 'hire').length;
  const added = people.filter((person) => person.source === 'standalone').length;
  const ready = mobilising.filter((person) => person.ready).length;
  const average = mobilising.length ? Math.round(mobilising.reduce((sum, person) => sum + person.compliant, 0) / mobilising.length) : 0;
  const needs = [
    ...queue.map((person) => ({ person, label: `${candidateName(person.candidate)} is ready to deploy`, href: `/portal/onboard/add?c=${person.id}`, cta: 'Deploy →' })),
    ...mobilising.filter((person) => person.ready && !person.employment).map((person) => ({ person, label: `${candidateName(person.candidate)} is ready: who employs them?`, href: `/portal/onboard/mobilising?c=${person.id}`, cta: 'Choose →' })),
  ];

  return (
    <>
      <PageHeader product="onboard" title="Onboard overview" sub="A clean snapshot of who is mobilising, who is ready, and what needs you." actions={[...ONBOARD_ACTIONS]} />
      <Stats items={[
        { n: mobilising.length, label: 'mobilising', colour: 'var(--onboard)' },
        { n: ready, label: 'ready to start', colour: 'var(--green)' },
        { n: `${average}%`, label: 'average compliant' },
        { n: needs.length, label: 'needs you', colour: 'var(--orange)' },
      ]} />

      <div className="source-grid">
        <section className="card source-card">
          <div>
            <b>From Cobba Hire</b>
            <small style={{ display: 'block', marginTop: 4, color: 'var(--dim)' }}>Hired candidates wait on Add a new hire until you deploy a template</small>
          </div>
          <b className="count" style={{ color: 'var(--hire)' }}>{fromHire}</b>
        </section>
        <Link href="/portal/onboard/add" className="card source-card">
          <div>
            <b>Added by you</b>
            <small style={{ display: 'block', marginTop: 4, color: 'var(--dim)' }}>Standalone hires deployed with a template</small>
          </div>
          <b className="count">{added}</b>
        </Link>
      </div>

      <section className="card">
        <div className="card-h">New starters<small>Soonest start first</small></div>
        {mobilising.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No new starters yet. <Link href="/portal/onboard/add">Add a new hire</Link>, or hire someone in Cobba Hire.</div>}
        {mobilising.map((person) => (
          <Link key={person.id} href={`/portal/onboard/mobilising?c=${person.id}`} className="starter-row">
            <div className="grow">
              <b>{candidateName(person.candidate)}</b>
              <small style={{ display: 'block', color: 'var(--dim)', marginTop: 2 }}>{person.role} · {person.site}{person.start_date ? ` · ${fmtDate(person.start_date, me.timezone)}` : ''} · {startCountdown(person.start_date, me.timezone)}</small>
              <div className="starter-meta">
                <div className={person.ready ? 'progress done' : 'progress'} style={{ flex: '1 1 140px', marginTop: 0 }}><div style={{ width: `${person.compliant}%` }} /></div>
                <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{person.compliant}%</span>
                <span className={person.source === 'hire' ? 'pill blue' : 'pill grey'}>{person.source === 'hire' ? 'From Cobba Hire' : 'Added by you'}</span>
              </div>
            </div>
            <span className={`pill ${person.ready ? 'green' : 'orange'}`}>{person.ready ? 'Ready to start' : `Working · ${person.red} to go`}</span>
          </Link>
        ))}
      </section>

      <section className="card">
        <div className="card-h">Needs you</div>
        {needs.length === 0 && <div className="pad" style={{ color: 'var(--muted)', fontSize: 14 }}>Nothing right now.</div>}
        {needs.map((row) => (
          <div key={row.person.id} className="list-row">
            <div className="grow">
              <b>{row.label}</b>
              <small>{row.person.role} · {row.person.site}</small>
            </div>
            <Link href={row.href} className="btn mint">{row.cta}</Link>
          </div>
        ))}
      </section>
    </>
  );
}
