import { fmtSlot } from './format';

/** Interview times use Western Australia as the standard. A user can pick another zone. */

export const INTERVIEW_TIME_ZONE = 'Australia/Perth';
export const INTERVIEW_WINDOWS_TIME_ZONE = 'W. Australia Standard Time';

export type InterviewZone = {
  iana: string;
  label: string;
  windows: string;
  abbr: string;
};

export const INTERVIEW_ZONES: InterviewZone[] = [
  { iana: 'Australia/Perth', label: 'Australia/Perth (AWST)', windows: 'W. Australia Standard Time', abbr: 'AWST' },
  { iana: 'Australia/Eucla', label: 'Australia/Eucla (ACWST)', windows: 'Aus Central W. Standard Time', abbr: 'ACWST' },
  { iana: 'Australia/Darwin', label: 'Australia/Darwin (ACST)', windows: 'AUS Central Standard Time', abbr: 'ACST' },
  { iana: 'Australia/Adelaide', label: 'Australia/Adelaide (ACST)', windows: 'Cen. Australia Standard Time', abbr: 'ACST' },
  { iana: 'Australia/Brisbane', label: 'Australia/Brisbane (AEST)', windows: 'E. Australia Standard Time', abbr: 'AEST' },
  { iana: 'Australia/Sydney', label: 'Australia/Sydney (AEST)', windows: 'AUS Eastern Standard Time', abbr: 'AEST' },
  { iana: 'Australia/Melbourne', label: 'Australia/Melbourne (AEST)', windows: 'AUS Eastern Standard Time', abbr: 'AEST' },
  { iana: 'Australia/Hobart', label: 'Australia/Hobart (AEST)', windows: 'Tasmania Standard Time', abbr: 'AEST' },
  { iana: 'Australia/Lord_Howe', label: 'Australia/Lord Howe (LHST)', windows: 'Lord Howe Standard Time', abbr: 'LHST' },
];

export function interviewSlot(date: string | Date, timeZone?: string | null) {
  const zone = interviewZone(timeZone);
  return `${fmtSlot(date, zone.iana)} ${zone.abbr}`;
}

export function interviewZone(value: string | null | undefined): InterviewZone {
  const raw = String(value ?? '').trim();
  return INTERVIEW_ZONES.find((zone) => zone.iana === raw) ?? INTERVIEW_ZONES[0];
}

type Wall = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function wallParts(date: Date, iana: string): Wall {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: iana,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? '0');
  const hour = read('hour');
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: hour === 24 ? 0 : hour,
    minute: read('minute'),
    second: read('second'),
  };
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

/** Local wall-clock for Microsoft Graph, with no Z suffix. */
export function graphDateTime(date: Date, iana = INTERVIEW_TIME_ZONE) {
  const wall = wallParts(date, interviewZone(iana).iana);
  return `${wall.year}-${pad(wall.month)}-${pad(wall.day)}T${pad(wall.hour)}:${pad(wall.minute)}:${pad(wall.second)}`;
}

export function zoneOffset(date: Date, iana: string) {
  const wall = wallParts(date, iana);
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  const minutes = Math.round((asUtc - date.getTime()) / 60000);
  const sign = minutes >= 0 ? '+' : '-';
  const abs = Math.abs(minutes);
  return `${sign}${pad(Math.floor(abs / 60))}${pad(abs % 60)}`;
}

function icsLocal(date: Date, iana: string) {
  const wall = wallParts(date, iana);
  return `${wall.year}${pad(wall.month)}${pad(wall.day)}T${pad(wall.hour)}${pad(wall.minute)}${pad(wall.second)}`;
}

function icsUtc(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function icsText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function vtimezone(iana: string, abbr: string) {
  const january = zoneOffset(new Date('2026-01-15T04:00:00Z'), iana);
  const july = zoneOffset(new Date('2026-07-15T04:00:00Z'), iana);
  if (january === july) {
    return [
      'BEGIN:VTIMEZONE',
      `TZID:${iana}`,
      'BEGIN:STANDARD',
      'DTSTART:19700101T000000',
      `TZOFFSETFROM:${january}`,
      `TZOFFSETTO:${january}`,
      `TZNAME:${abbr}`,
      'END:STANDARD',
      'END:VTIMEZONE',
    ].join('\r\n');
  }
  const standard = july;
  const daylight = january;
  return [
    'BEGIN:VTIMEZONE',
    `TZID:${iana}`,
    'BEGIN:STANDARD',
    'DTSTART:19700405T030000',
    `TZOFFSETFROM:${daylight}`,
    `TZOFFSETTO:${standard}`,
    `TZNAME:${abbr}`,
    'RRULE:FREQ=YEARLY;BYMONTH=4;BYDAY=1SU',
    'END:STANDARD',
    'BEGIN:DAYLIGHT',
    'DTSTART:19701004T020000',
    `TZOFFSETFROM:${standard}`,
    `TZOFFSETTO:${daylight}`,
    `TZNAME:${abbr}`,
    'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=1SU',
    'END:DAYLIGHT',
    'END:VTIMEZONE',
  ].join('\r\n');
}

export function buildInterviewIcs(input: {
  uid: string;
  summary: string;
  description: string;
  start: Date;
  end: Date;
  timeZone?: string | null;
  organizerEmail: string;
  organizerName: string;
  attendees: { name: string; email: string }[];
  url?: string | null;
}) {
  const zone = interviewZone(input.timeZone);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cobba Hire//Interviews//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    vtimezone(zone.iana, zone.abbr),
    'BEGIN:VEVENT',
    `UID:${icsText(input.uid)}`,
    `DTSTAMP:${icsUtc(new Date())}`,
    `DTSTART;TZID=${zone.iana}:${icsLocal(input.start, zone.iana)}`,
    `DTEND;TZID=${zone.iana}:${icsLocal(input.end, zone.iana)}`,
    `SUMMARY:${icsText(input.summary)}`,
    `DESCRIPTION:${icsText(input.description)}`,
    `ORGANIZER;CN=${icsText(input.organizerName)}:mailto:${input.organizerEmail}`,
    ...input.attendees.filter((person) => person.email).map((person) => `ATTENDEE;CN=${icsText(person.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${person.email}`),
    input.url ? `URL:${icsText(input.url)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);
  return `${lines.join('\r\n')}\r\n`;
}
