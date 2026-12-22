import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { candidateName, fmtDate } from '@/lib/hire/format';
import { chooseEmployment } from '@/lib/hire/onboard-actions';
import { ONBOARD_ACTIONS } from '@/lib/hire/onboard-view';
import { loadOnboard, startCountdown } from '@/lib/hire/portal-state';
import { CandidateHeadshot } from '@/components/hire/CandidateHeadshot';
import { CopyCandidateLink } from '@/components/hire/CopyCandidateLink';
import { MobilisingChecklist } from '@/components/hire/MobilisingChecklist';
import { OnboardCvLink } from '@/components/hire/OnboardCvLink';
import { ensureRegisterRecord } from '@/lib/hire/registration-store';

export const metadata = { title: 'Mobilising' };

function starterStatus(person: { ready: boolean; red: number }) {
  if (person.ready) return { label: 'Ready to start', tone: 'green' };
  return { label: `Working · ${person.red} to go`, tone: 'orange' };
}

export default async function Mobilising({ searchParams }: { searchParams: Promise<{ c?: string; site?: string; book?: string }> }) {
  const me = await requireMember();
  const query = await searchParams;
  const loaded = await loadOnboard(me.customerId);
  const sites = [...new Set(loaded.mobilising.map((person) => person.site).filter(Boolean))];
  const people = loaded.mobilising.filter((person) => !query.site || person.site === query.site);
  const current = people.find((person) => person.id === query.c) ?? people[0];
  const template = loaded.templates.find((row) => row.id === current?.templateId) ?? loaded.templates[0];
  const registration = current && template ? await ensureRegisterRecord({
    customerId: me.customerId,
    personId: current.id,
    firstName: current.candidate.first_name || 'there',
    mobile: current.candidate.mobile,
    email: current.candidate.email,
    template,
  }) : null;
  const currentStatus = current ? starterStatus(current) : null;

  return (
    <>
      <PageHeader product="onboard" title="Mobilising" sub="Soonest start first. Open a starter to update every checklist item." actions={[...ONBOARD_ACTIONS]} />
      <form className="filters" method="get">
        {current && <input type="hidden" name="c" value={current.id} />}
        <label className="fld"><span>Site</span>
          <select name="site" defaultValue={query.site ?? ''}>
            <option value="">All sites</option>
            {sites.map((site) => <option key={site} value={site}>{site}</option>)}
          </select>
        </label>
        <button type="submit" className="btn ghost">Filter</button>
      </form>
      <div className="master">
        <section className="card" style={{ overflow: 'hidden' }}>
          <div className="card-h">New starters<small>{people.length}</small></div>
          {people.map((person) => {
            const status = starterStatus(person);
            return (
              <div key={person.id} className="starter-row">
                <Link href={`/portal/onboard/mobilising?c=${person.id}${query.site ? `&site=${encodeURIComponent(query.site)}` : ''}`} className="sel onboard starter-pick" aria-current={person.id === current?.id}>
                  <CandidateHeadshot first={person.candidate.first_name} last={person.candidate.last_initial} />
                  <span className="grow">
                    <b>{candidateName(person.candidate)}</b>
                    <small>{person.role} · {person.site}</small>
                    <small>{person.start_date ? fmtDate(person.start_date, me.timezone) : 'Start to be confirmed'} · {startCountdown(person.start_date, me.timezone)}</small>
                    <span className={person.source === 'hire' ? 'pill blue' : 'pill grey'}>{person.source === 'hire' ? 'From Cobba Hire' : 'Added by you'}</span>
                    <span className={`pill ${status.tone}`}>{status.label}</span>
                  </span>
                </Link>
                {person.ready && <a className="btn ghost starter-pack" href={`/api/portal/onboard/mobe-pack?personId=${person.id}`}>Download Mobe Pack</a>}
              </div>
            );
          })}
          {people.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No new starters match this site.</div>}
        </section>
        {current && template ? (
          <section className="card checklist">
            <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="detail-who">
                  <CandidateHeadshot first={current.candidate.first_name} last={current.candidate.last_initial} size="lg" />
                  <div>
                    <div style={{ fontFamily: 'var(--font-sg)', fontSize: 24, fontWeight: 700 }}>{candidateName(current.candidate)}</div>
                    {current.cvFileName && <OnboardCvLink personId={current.id} name={current.legalName || candidateName(current.candidate)} />}
                    {current.ready && <a className="btn ghost" href={`/api/portal/onboard/mobe-pack?personId=${current.id}`}>Download Mobe Pack</a>}
                    <div className="meta-tags">
                      <span>{current.role}</span>
                      <span>{current.site}</span>
                      <span>{current.start_date ? fmtDate(current.start_date, me.timezone) : 'Start to be confirmed'}</span>
                      <span>{current.source === 'hire' ? 'From Cobba Hire' : 'Added by you'}</span>
                    </div>
                  </div>
                </div>
                {currentStatus && <span className={`pill ${currentStatus.tone}`}>{currentStatus.label}</span>}
              </div>
              {registration && <CopyCandidateLink href={`/onboard/register/${registration.token}`} />}
              {registration?.lastChaseText && <p className="setup-copy">Last document chase sent by SMS and email.</p>}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)' }}><span>Compliance</span><span>{current.compliant}%</span></div>
                <div className={current.ready ? 'progress done' : 'progress'}><div style={{ width: `${current.compliant}%` }} /></div>
              </div>
            </div>
            <MobilisingChecklist
              personId={current.id}
              sections={template.sections}
              answers={current.answers}
              notes={current.notes}
              medicalBooking={current.medicalBooking}
              canEdit={me.role === 'admin' || me.role === 'manager'}
              bookOpen={query.book === '1'}
              timezone={me.timezone}
            />
            {current.ready && (
              <div className="pad mobe-ready">
                <div className="lab" style={{ color: 'var(--onboard)' }}>Mobe Pack</div>
                <p>The Mobe Pack auto-sends to the Customer Set-up email{current.mobeTo ? ` ${current.mobeTo}` : ''} with <b>CC: hello@cobbabot.com.au</b>.</p>
                {current.mobeSentAt && <p className="pill green">Mobe Pack sent · CC: hello@cobbabot.com.au</p>}
                {current.employment === 'pay' && <p>This worker moved to Cobba Pay.</p>}
                {current.employment === 'direct' && <p>Marked as a direct hire. Nothing was deployed to Cobba Pay.</p>}
                {!current.employment && (
                  <div className="choice">
                    <form action={chooseEmployment}>
                      <input type="hidden" name="personId" value={current.id} />
                      <button type="submit" name="choice" value="pay" className="btn mint">Cobba Pay (payroll managed)</button>
                    </form>
                    <form action={chooseEmployment}>
                      <input type="hidden" name="personId" value={current.id} />
                      <button type="submit" name="choice" value="direct" className="btn ghost">Hire directly</button>
                    </form>
                  </div>
                )}
              </div>
            )}
          </section>
        ) : <section className="card pad" style={{ color: 'var(--muted)' }}>Deploy a hire to open their checklist.</section>}
      </div>
    </>
  );
}
