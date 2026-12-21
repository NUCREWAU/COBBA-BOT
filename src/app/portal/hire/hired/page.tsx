import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { getHired } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { AddToOnboardButton } from '@/components/hire/AddToOnboardButton';
import { candidateName, fmtDate } from '@/lib/hire/format';

export const metadata = { title: 'Hired' };

const CARRY = ['Contact details and form answers', 'Licences, tickets and documents', 'Police check and right to work', 'Two completed references', 'Signed offer'];

export default async function Hired() {
  const me = await requireMember();
  const hired = await getHired(me.customerId);
  const top = hired[0];
  return (
    <>
      <PageHeader product="hire" title="Hired" sub="Click Add to Onboard and their Cobba Hire details move straight into Cobba Onboard." />
      <div className="cols">
        {top ? (
          <section className="card c2" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 18, flexBasis: 560 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div><div className="lab" style={{ color: 'var(--green)' }}>Hired · offer sent to e-sign</div>
                <div style={{ fontFamily: 'var(--font-sg)', fontSize: 22, fontWeight: 700, marginTop: 4 }}>{candidateName(top.candidate)} · {top.role}</div>
                <div style={{ fontSize: 13, color: 'var(--dim)' }}>Hired {fmtDate(top.hired_at, me.timezone)}{top.start_date ? ` · start ${fmtDate(top.start_date, me.timezone)}` : ''}{top.site ? ` · ${top.site}` : ''}</div>
                <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>{[top.candidate.mobile, top.candidate.email].filter(Boolean).join(' · ')}</div></div>
              <span className="pill orange">In Cobba Onboard</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 220px', border: '1px solid #2c4a63', borderRadius: 14, padding: 14 }}><b style={{ color: 'var(--hire)' }}>Cobba Hire</b><div style={{ fontSize: 12.5, color: 'var(--dim)', marginTop: 2 }}>Collected everything</div></div>
              <span style={{ fontSize: 22, color: 'var(--orange)' }}>→</span>
              <div style={{ flex: '1 1 220px', border: '1px solid var(--orange)', borderRadius: 14, padding: 14 }}><b style={{ color: 'var(--orange)' }}>Cobba Onboard</b><div style={{ fontSize: 12.5, color: 'var(--dim)', marginTop: 2 }}>Starts with {top.items_done} of {top.items_total} done</div></div>
            </div>
            <div><div className="lab">Carried over, nothing retyped</div><div className="ticks" style={{ ['--accent' as string]: 'var(--green)' }}>{CARRY.map((c) => <div key={c}>{c}</div>)}</div></div>
            <div><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#bdbdbd' }}><span>Onboarding</span><span>{top.items_done} of {top.items_total}</span></div>
              <div className="progress"><div style={{ width: `${Math.round((top.items_done / top.items_total) * 100)}%` }} /></div></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
              <Link href="/portal/onboard/mobilising" className="btn ghost">Open in Cobba Onboard</Link>
              <AddToOnboardButton vacancyCandidateId={top.id} />
            </div>
          </section>
        ) : <section className="card c2 pad" style={{ color: 'var(--muted)' }}>No one hired yet. When you click Hire after an interview, they appear here.</section>}
        <section className="card c1" style={{ overflow: 'hidden' }}>
          <div className="card-h" style={{ fontSize: 14.5 }}>Hired this month</div>
          {hired.map((h) => (
            <div key={h.id} className="list-row">
              <div className="grow"><b style={{ fontSize: 14 }}>{candidateName(h.candidate)}</b><small>{h.role} · {fmtDate(h.hired_at, me.timezone)}</small></div>
              <AddToOnboardButton vacancyCandidateId={h.id} />
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
