'use client';

import { useActionState, useState } from 'react';
import { pickTime, type PickState } from './actions';

export function PickTime(p: {
  token: string;
  first: string;
  role: string;
  mode: 'teams' | 'phone';
  dates: { ymd: string; day: string; dm: string }[];
  times: string[];
  timeZone: string;
  zones: { iana: string; label: string }[];
}) {
  const [state, action, pending] = useActionState<PickState, FormData>(pickTime, {});
  const [date, setDate] = useState(p.dates[0]?.ymd ?? '');
  const [time, setTime] = useState('');
  const [timeZone, setTimeZone] = useState(p.timeZone);
  if (state.ok) return <div className="banner ok">Thanks {p.first}, you're booked for {state.slot}. Your invite is on its way from hello@cobbabot.com.au.</div>;
  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <input type="hidden" name="token" value={p.token} /><input type="hidden" name="date" value={date} /><input type="hidden" name="time" value={time} /><input type="hidden" name="timezone" value={timeZone} />
      <h1 style={{ margin: 0, fontFamily: 'var(--font-sg)', fontSize: 22 }}>Hi {p.first}, choose a time that suits</h1>
      <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>{p.role} · {p.mode === 'teams' ? 'Microsoft Teams' : 'Phone'} · 30 mins · {p.zones.find((zone) => zone.iana === timeZone)?.label ?? 'Australia/Perth (AWST)'}</p>
      <label className="fld"><span>Time zone</span>
        <select aria-label="Time zone" value={timeZone} onChange={(event) => setTimeZone(event.target.value)}>
          {p.zones.map((zone) => <option key={zone.iana} value={zone.iana}>{zone.label}</option>)}
        </select>
      </label>
      <div className="days" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {p.dates.map((d) => <button key={d.ymd} type="button" className="slot" aria-pressed={d.ymd === date} onClick={() => { setDate(d.ymd); setTime(''); }}><small>{d.day}</small>{d.dm}</button>)}
      </div>
      <div className="times" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {p.times.map((t) => <button key={t} type="button" className="slot" aria-pressed={t === time} onClick={() => setTime(t)}>{t}</button>)}
      </div>
      {state.error && <div className="banner err" role="alert">{state.error}</div>}
      <button type="submit" className="btn" disabled={!time || pending} style={{ background: 'var(--hire)', color: '#050505' }}>{pending ? 'Booking…' : 'Confirm this time'}</button>
    </form>
  );
}
