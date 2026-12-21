import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { candidateName, fmtDate } from '@/lib/hire/format';
import { chooseEmployment, setChecklistAnswer } from '@/lib/hire/onboard-actions';
import { sectionLabel } from '@/lib/hire/onboard-catalog';
import { ONBOARD_ACTIONS } from '@/lib/hire/onboard-view';
import { loadOnboard, startCountdown } from '@/lib/hire/portal-state';
import { MEDICAL_PROVIDERS } from '@/lib/hire/medical-providers';
import { BookMedicalButton } from '@/components/hire/BookMedicalButton';
import { CandidateHeadshot } from '@/components/hire/CandidateHeadshot';
import { OverridePdfButton } from '@/components/hire/OverridePdfButton';
import { appointmentLabel } from '@/lib/hire/medical-booking';
import { ensureRegisterRecord } from '@/lib/hire/registration-store';

export const metadata = { title: 'Mobilising' };

export default async function Mobilising({ searchParams }: { searchParams: Promise<{ c?: string; client?: string; site?: string; consultant?: string; book?: string }> }) {
  const me = await requireMember();
  const query = await searchParams;
  const loaded = await loadOnboard(me.customerId);
  const clients = [...new Set(loaded.mobilising.map((person) => person.client))];
  const sites = [...new Set(loaded.mobilising.map((person) => person.site).filter(Boolean))];
  const consultants = [...new Set(loaded.mobilising.map((person) => person.consultant))];
  const people = loaded.mobilising.filter((person) =>
    (!query.client || person.client === query.client)
    && (!query.site || person.site === query.site)
    && (!query.consultant || person.consultant === query.consultant));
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

  return (
    <>
      <PageHeader product="onboard" title="Mobilising" sub="Soonest start first. Open a starter to update every checklist item." actions={[...ONBOARD_ACTIONS]} />
      <form className="filters" method="get">
        {current && <input type="hidden" name="c" value={current.id} />}
        <label className="fld"><span>Client</span>
          <select name="client" defaultValue={query.client ?? ''}>
            <option value="">All clients</option>
            {clients.map((client) => <option key={client} value={client}>{client}</option>)}
          </select>
        </label>
        <label className="fld"><span>Site</span>
          <select name="site" defaultValue={query.site ?? ''}>
            <option value="">All sites</option>
            {sites.map((site) => <option key={site} value={site}>{site}</option>)}
          </select>
        </label>
        <label className="fld"><span>Consultant</span>
          <select name="consultant" defaultValue={query.consultant ?? ''}>
            <option value="">All consultants</option>
            {consultants.map((consultant) => <option key={consultant} value={consultant}>{consultant}</option>)}
          </select>
        </label>
        <button type="submit" className="btn ghost">Filter</button>
      </form>
      <div className="master">
        <section className="card" style={{ overflow: 'hidden' }}>
          <div className="card-h">New starters<small>{people.length}</small></div>
          {people.map((person) => (
            <div key={person.id} className="starter-row">
              <Link href={`/portal/onboard/mobilising?c=${person.id}`} className="sel onboard starter-pick" aria-current={person.id === current?.id}>
                <CandidateHeadshot first={person.candidate.first_name} last={person.candidate.last_initial} />
                <span className="grow">
                  <b>{candidateName(person.candidate)}</b>
                  <small>{person.role} · {person.site}</small>
                  <small>{person.start_date ? fmtDate(person.start_date, me.timezone) : 'Start to be confirmed'} · {startCountdown(person.start_date, me.timezone)}</small>
                  <span className={person.source === 'hire' ? 'pill blue' : 'pill grey'}>{person.source === 'hire' ? 'From Cobba Hire' : 'Added by you'}</span>
                  <span className={`pill ${person.ready ? 'green' : 'red'}`}>{person.ready ? 'READY TO START' : `NOT READY - ${person.red} red`}</span>
                </span>
              </Link>
              {person.ready && <a className="btn ghost starter-pack" href={`/api/portal/onboard/mobe-pack?personId=${person.id}`}>Download Mobe Pack</a>}
            </div>
          ))}
          {people.length === 0 && <div className="pad" style={{ color: 'var(--muted)' }}>No new starters match these filters.</div>}
        </section>
        {current && template ? (
          <section className="card checklist">
            <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="detail-who">
                  <CandidateHeadshot first={current.candidate.first_name} last={current.candidate.last_initial} size="lg" />
                  <div>
                  <div style={{ fontFamily: 'var(--font-sg)', fontSize: 24, fontWeight: 700 }}>{candidateName(current.candidate)}</div>
                  {current.ready && <a className="btn ghost" href={`/api/portal/onboard/mobe-pack?personId=${current.id}`}>Download Mobe Pack</a>}
                  <div className="meta-tags">
                    <span>{current.role}</span>
                    <span>{current.site}</span>
                    <span>{current.start_date ? fmtDate(current.start_date, me.timezone) : 'Start to be confirmed'}</span>
                    <span>{current.source === 'hire' ? 'From Cobba Hire' : 'Added by you'}</span>
                    <span>{current.templateName ?? template.name}</span>
                  </div>
                  </div>
                </div>
                <span className={`pill ${current.ready ? 'green' : 'red'}`}>{current.ready ? 'COMPLIANT · READY TO START' : 'NOT READY'}</span>
              </div>
              {registration && <p className="setup-copy">Candidate registration link: <a href={`/onboard/register/${registration.token}`}>/onboard/register/{registration.token}</a></p>}
              {registration?.lastChaseText && <p className="setup-copy">Last document chase sent by SMS and email.</p>}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)' }}><span>Compliance</span><span>{current.compliant}%</span></div>
                <div className={current.ready ? 'progress done' : 'progress'}><div style={{ width: `${current.compliant}%` }} /></div>
              </div>
            </div>
            {template.sections.map((section) => (
              <div key={section.n}>
                <h2 className="sec-h">{sectionLabel(section)}</h2>
                {section.items.filter((item) => !item.hidden).map((item) => {
                  const answer = current.answers[item.id] ?? 'no';
                  const note = current.notes[item.id] || (answer === 'yes' ? 'Complete' : answer === 'na' ? 'Not required' : 'Still outstanding');
                  const booking = item.title === 'Medical Booking' ? current.medicalBooking : null;
                  return (
                    <div key={item.id} className="check-row">
                      <div className="grow">
                        <b>{item.title}</b>
                        <small>{booking ? (booking.status === 'confirmed' ? `Confirmed · ${booking.providerName}` : `Booking requested · ${booking.providerName}`) : note}</small>
                        {booking?.status === 'confirmed' && (
                          <small className="booking-confirm">
                            {booking.providerName}
                            {booking.appointmentAt ? ` · ${appointmentLabel(booking.appointmentAt, me.timezone)}` : ''}
                            {booking.clinicLocation ? ` · ${booking.clinicLocation}` : ''}
                            {booking.bookingReference ? ` · Ref ${booking.bookingReference}` : ''}
                          </small>
                        )}
                        {booking?.status === 'requested' && (
                          <small>{[booking.preferredDate ? `Preferred ${booking.preferredDate}` : '', booking.locationNotes, booking.testType].filter(Boolean).join(' · ')}</small>
                        )}
                        {item.title === 'Medical Booking' && <div style={{ marginTop: 8 }}><BookMedicalButton personId={current.id} defaultOpen={query.book === '1'} /></div>}
                        {(me.role === 'admin' || me.role === 'manager') && <div style={{ marginTop: 8 }}><OverridePdfButton personId={current.id} itemId={item.id} /></div>}
                      </div>
                      <div className="yna">
                        {(['yes', 'no', 'na'] as const).map((value) => (
                          <form key={value} action={setChecklistAnswer}>
                            <input type="hidden" name="personId" value={current.id} />
                            <input type="hidden" name="itemId" value={item.id} />
                            <button type="submit" name="answer" value={value} className={answer === value ? `on ${value}` : ''} aria-pressed={answer === value}>{value === 'na' ? 'N/A' : value.toUpperCase()}</button>
                          </form>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {section.n === 2 && (
                  <div className="pad provider-quick">
                    <div className="lab" style={{ color: 'var(--onboard)' }}>Booking quick-links</div>
                    {MEDICAL_PROVIDERS.map((provider) => {
                      const connected = Boolean(loaded.state.medicalProviders[provider.id]);
                      return (
                        <div key={provider.id} className="provider-row">
                          <div className="grow">
                            <b>{provider.name}</b>
                            <small>{connected ? 'Connected for bookings and results' : 'Not connected'}</small>
                          </div>
                          <span className={connected ? 'pill green' : 'pill grey'}>{connected ? 'Connected' : 'Not connected'}</span>
                          <div className="provider-links">
                            {provider.portals.map((portal) => (
                              <a key={portal.href} href={portal.href} className="btn ghost" target="_blank" rel="noreferrer">Open provider portal</a>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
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
