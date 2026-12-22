import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { getCustomer, getShortlist } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { candidateName, stars } from '@/lib/hire/format';
import { NotThisTimeButton } from './NotThisTimeButton';
import { ShortlistReferences } from '@/components/hire/ReferenceCheckViewer';
import { ViewCvButton } from '@/components/hire/CvViewer';
import type { CandidateCv } from '@/lib/hire/cv';
import { referenceAttachment } from '@/lib/hire/reference-checks';
import { fmtDate } from '@/lib/hire/format';

export const instant = false;
export const metadata = { title: 'Shortlist' };

function tag(s: { stage: string; flag: string | null; refs: { status: string }[] }) {
  if (s.flag) return { t: 'Flag to review', c: 'pill orange' };
  if (s.stage === 'interview') return { t: 'Interview', c: 'pill blue' };
  if (s.refs.some((r) => r.status !== 'done')) return { t: 'References under way', c: 'pill orange' };
  return { t: 'Ready to book', c: 'pill green' };
}

function cvOf(row: { headline: string | null; form: { label: string; value: string }[]; candidate: { id: string; first_name: string; last_initial: string; location?: string | null; hasFile?: boolean }; vacancy: { title: string } }): CandidateCv {
  return {
    id: row.candidate.id,
    first_name: row.candidate.first_name,
    last_initial: row.candidate.last_initial,
    headline: row.headline,
    role: row.vacancy.title,
    location: row.candidate.location ?? null,
    hasFile: row.candidate.hasFile,
    form: row.form,
  };
}

export default async function Shortlist({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const me = await requireMember();
  const { c } = await searchParams;
  const [list, customer] = await Promise.all([getShortlist(me.customerId), getCustomer(me.customerId)]);
  const cur = list.find((x) => x.id === c) ?? list.find((x) => x.flag) ?? list[0];

  return (
    <>
      <PageHeader product="hire" title="Shortlist" sub="Everyone who meets your must-haves, form back, references under way." />
      <div className="cols">
        <section className="card c1" style={{ maxWidth: 420, overflow: 'hidden' }}>
          <div className="card-h" style={{ fontSize: 14.5 }}>Shortlisted · {list.length} shown</div>
          {list.map((s) => {
            const t = tag(s);
            return (
              <div key={s.id} className="shortlist-item" aria-current={s.id === cur?.id}>
                <Link href={`/portal/hire/shortlist?c=${s.id}`} className="sel" aria-current={s.id === cur?.id} style={{ flexDirection: 'column', gap: 6 }}>
                  <b>{candidateName(s.candidate)} <span className="stars">{stars(s.stars)}</span></b>
                  <small>{s.headline ?? s.vacancy.title}</small>
                  <span className={t.c} style={{ alignSelf: 'flex-start' }}>{t.t}</span>
                </Link>
                <ViewCvButton candidate={cvOf(s)} />
              </div>
            );
          })}
          {list.length === 0 && <div className="pad" style={{ color: 'var(--muted)', fontSize: 14 }}>No one shortlisted yet. You'll get an alert the moment someone is.</div>}
        </section>

        {cur && (
          <section className="card c2 pad" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div><div style={{ fontFamily: 'var(--font-sg)', fontSize: 22, fontWeight: 700 }}>{candidateName(cur.candidate)} <span className="stars" style={{ fontSize: 16 }}>{stars(cur.stars)}</span></div>
                <div style={{ fontSize: 13, color: 'var(--dim)' }}>{cur.headline ?? cur.vacancy.title}</div></div>
              <div className="cv-detail-actions">
                <ViewCvButton candidate={cvOf(cur)} />
                {cur.stage === 'shortlisted' && (
                  <>
                    <NotThisTimeButton id={cur.id} />
                    <Link href={`/portal/hire/interviews?c=${cur.id}`} className="btn orange">Book interview →</Link>
                  </>
                )}
              </div>
            </div>
            {cur.flag && <div className="banner warn">⚑ {cur.flag} A person reviews this. It is never an automatic no.</div>}
            <div><div className="lab" style={{ color: 'var(--hire)' }}>Why Cobba shortlisted them</div><div className="why">{cur.why.map((w) => <span key={w}>✓ {w}</span>)}</div></div>
            <div><div className="lab">Their branded form</div>
              <div className="kv">{cur.form.map((q) => <div key={q.label}><span>{q.label}</span><span>{q.value}</span></div>)}</div>
              {cur.form.length === 0 && <div style={{ color: 'var(--muted)', fontSize: 13.5, marginTop: 8 }}>Form not back yet.</div>}
            </div>
            <ShortlistReferences
              brand={{ companyName: customer?.name || 'Company', logoUrl: customer?.brand_logo_url, colour: customer?.brand_colour }}
              attachments={cur.refs.map((ref) => referenceAttachment({
                id: ref.id,
                refereeLabel: ref.referee_label,
                status: ref.status,
                summary: ref.summary,
                fileUrl: ref.file_url,
                fileName: ref.file_name,
                candidateName: candidateName(cur.candidate),
                role: cur.vacancy.title,
                verifiedOn: ref.completed_at ? fmtDate(ref.completed_at, me.timezone) : undefined,
              }))}
            />
          </section>
        )}
      </div>
    </>
  );
}
