/** Australian formats: dd/mm/yyyy, 24-hour time, in the customer's time zone. */
export function fmtDate(d: string | Date, tz = 'Australia/Perth') {
  return new Intl.DateTimeFormat('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz }).format(new Date(d));
}
export function fmtShortDay(d: string | Date, tz = 'Australia/Perth') {
  const date = new Date(d);
  const day = new Intl.DateTimeFormat('en-AU', { weekday: 'short', timeZone: tz }).format(date);
  const dm = new Intl.DateTimeFormat('en-AU', { day: '2-digit', month: '2-digit', timeZone: tz }).format(date);
  return `${day} ${dm}`;
}
export function fmtTime(d: string | Date, tz = 'Australia/Perth') {
  return new Intl.DateTimeFormat('en-AU', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date(d));
}
export function fmtSlot(d: string | Date, tz = 'Australia/Perth') {
  return `${fmtShortDay(d, tz)} at ${fmtTime(d, tz)}`;
}
export function candidateName(c: { first_name: string; last_initial: string }) {
  return `${c.first_name} ${c.last_initial}.`;
}
export function stars(n: number | null | undefined) {
  return n ? '★'.repeat(n) : '';
}

/**
 * Wall-clock time in a zone -> UTC Date. e.g. zonedToUtc('2026-12-22', '10:30', 'Australia/Perth').
 * Works for any IANA zone, including daylight saving.
 */
export function zonedToUtc(ymd: string, hm: string, tz: string): Date {
  const guess = new Date(`${ymd}T${hm}:00Z`);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(guess);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asIfUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return new Date(guess.getTime() - (asIfUtc - guess.getTime()));
}
