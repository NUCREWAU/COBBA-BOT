'use client';

import { useActionState, useState } from 'react';
import { useRouter } from 'next/navigation';
import { proposeInterview, type ProposeState } from '@/lib/hire/actions';
import { msg } from '@/lib/hire/messages';

export type DateOpt = { ymd: string; day: string; dm: string };

/** Client picks the date and time. Candidate gets a text to reply YES or NO. */
export function BookInterview(props: {
  candidates: { id: string; label: string; first: string }[];
  selectedId: string; role: string; dates: DateOpt[]; times: string[]; busy: string[]; outlookLinked: boolean;
  timeZone: string;
  zones: { iana: string; label: string; abbr: string }[];
  initialDate?: string; initialTime?: string; initialSent?: boolean;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ProposeState, FormData>(proposeInterview, {});
  const [date, setDate] = useState(props.initialDate ?? props.dates[0]?.ymd ?? '');
  const [time, setTime] = useState(props.initialTime ?? '');
  const sent = state.ok || !!props.initialSent;
  const [mode, setMode] = useState<'teams' | 'phone'>('teams');
  const cand = props.candidates.find((c) => c.id === props.selectedId)!;
  const d = props.dates.find((x) => x.ymd === date);
  const zone = props.zones.find((item) => item.iana === props.timeZone) ?? props.zones[0];
  const slot = d && time ? `${d.day} ${d.dm} at ${time} ${zone?.abbr ?? 'AWST'}` : '';
  const modeName = mode === 'teams' ? 'Teams' : 'phone';
  const busy = new Set(props.busy);

  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <input type="hidden" name="vacancyCandidateId" value={props.selectedId} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="minutes" value="30" />
      <input type="hidden" name="timezone" value={props.timeZone} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <div className="lab" style={{ color: 'var(--hire)' }}>Book interview</div>
          {props.candidates.length > 1
            ? <select aria-label="Candidate" value={props.selectedId} onChange={(e) => router.push(`/portal/hire/interviews?c=${e.target.value}`)}
                style={{ marginTop: 6, background: 'transparent', color: 'var(--text)', border: 0, fontFamily: 'var(--font-sg)', fontSize: 20, fontWeight: 700 }}>
                {props.candidates.map((c) => <option key={c.id} value={c.id} style={{ background: '#111' }}>{c.label}</option>)}
              </select>
            : <div style={{ fontFamily: 'var(--font-sg)', fontSize: 20, fontWeight: 700, marginTop: 4 }}>{cand.label}</div>}
        </div>
        <div className="toggle" role="group" aria-label="Interview type">
          <button type="button" aria-pressed={mode === 'teams'} onClick={() => setMode('teams')}>Microsoft Teams</button>
          <button type="button" aria-pressed={mode === 'phone'} onClick={() => setMode('phone')}>Phone</button>
        </div>
      </div>

      <label className="fld">
        <span>Time zone</span>
        <select
          aria-label="Time zone"
          value={props.timeZone}
          onChange={(event) => router.push(`/portal/hire/interviews?c=${props.selectedId}&tz=${encodeURIComponent(event.target.value)}`)}
        >
          {props.zones.map((item) => <option key={item.iana} value={item.iana}>{item.label}</option>)}
        </select>
        <small>Australia/Perth (AWST) is the standard. Times below use the zone you select.</small>
      </label>

      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#bdbdbd', marginBottom: 8 }}>1 · Pick a date</div>
        <div className="days">
          {props.dates.map((x) => (
            <button key={x.ymd} type="button" className="slot" aria-pressed={x.ymd === date} onClick={() => { setDate(x.ymd); setTime(''); }}>
              <small>{x.day}</small>{x.dm}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#bdbdbd' }}>2 · Pick a time · {zone?.label ?? 'Australia/Perth (AWST)'}</span>
          {props.outlookLinked && <span style={{ fontSize: 12, color: 'var(--dim)' }}>Crossed out = already in your Outlook calendar</span>}
        </div>
        <div className="times">
          {props.times.map((t) => (
            <button key={t} type="button" className="slot" disabled={busy.has(`${date} ${t}`)} aria-pressed={t === time} onClick={() => setTime(t)}>{t}</button>
          ))}
        </div>
      </div>

      {state.error && <div className="banner err" role="alert">{state.error}</div>}

      {sent ? (
        <div className="cols" style={{ gap: 14 }}>
          <div className="banner ok" style={{ flex: '1 1 260px', color: 'var(--soft)' }}>
            <b style={{ color: 'var(--green)' }}>✓ Sent to {cand.first} by SMS and email</b><br />
            Waiting for the reply.<br />
            <b style={{ color: 'var(--text)' }}>YES</b>: a Microsoft Teams invite goes from hello@cobbabot.com.au to {cand.first}, with you copied in. It introduces you both and holds the time, link and job details. The dashboard moves him to interview.<br />
            <b style={{ color: 'var(--text)' }}>NO</b>: {cand.first} gets a link to choose another time, and you get an alert.<br />
            Reminders go to both of you the day before and an hour before.
          </div>
          <div className="sms" style={{ flex: '0 1 270px' }}>
            <div style={{ fontSize: 11, color: 'var(--dim)', textAlign: 'center' }}>Text to {cand.first}</div>
            <div className="in">{msg.interviewAsk(cand.first, props.role, slot, modeName)}</div>
            <div className="out">YES</div>
            <div className="in">{msg.interviewBooked(modeName)}</div>
          </div>
        </div>
      ) : slot ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, background: '#111', borderRadius: 12, padding: '12px 14px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13.5 }}>3 · {slot} · {mode === 'teams' ? 'Teams' : 'Phone'} · 30 mins</span>
          <button type="submit" className="btn" disabled={pending} style={{ background: 'var(--hire)', color: '#050505' }}>{pending ? 'Sending…' : `Send to ${cand.first} to confirm (YES or NO)`}</button>
        </div>
      ) : null}
    </form>
  );
}
