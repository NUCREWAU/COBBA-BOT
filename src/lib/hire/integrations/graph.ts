import 'server-only';
import { buildInterviewIcs, graphDateTime, interviewZone } from '../interview-time';

/**
 * Microsoft Graph, app-only. hello@cobbabot.com.au (MS_ORGANISER) owns every Teams meeting and sends every email,
 * so clients do not need Teams set up or give Cobba access to create meetings.
 * Azure app permissions (application): Calendars.ReadWrite, Mail.Send, OnlineMeetings.ReadWrite.All.
 * Limit them to the hello@ mailbox with an Exchange application access policy.
 */
const GRAPH = 'https://graph.microsoft.com/v1.0';
const tokens = new Map<string, { token: string; exp: number }>();

async function token(tenant = process.env.MS_TENANT_ID!) {
  const hit = tokens.get(tenant);
  if (hit && hit.exp > Date.now() + 60_000) return hit.token;
  const res = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.MS_CLIENT_ID!,
      client_secret: process.env.MS_CLIENT_SECRET!,
      scope: 'https://graph.microsoft.com/.default',
      grant_type: 'client_credentials',
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Microsoft sign-in failed: ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  tokens.set(tenant, { token: j.access_token, exp: Date.now() + j.expires_in * 1000 });
  return j.access_token;
}

async function graph<T>(path: string, init: RequestInit & { tenant?: string } = {}): Promise<T> {
  const res = await fetch(`${GRAPH}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${await token(init.tenant)}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Graph ${path} failed: ${res.status} ${await res.text()}`);
  return (res.status === 202 || res.status === 204 ? undefined : await res.json()) as T;
}

type Person = { name: string; email: string };

/** Creates the interview in hello@'s calendar. Outlook sends the invite to the candidate, with the client copied in. */
export async function createInterviewEvent(p: {
  subject: string;
  html: string;
  description: string;
  startUtc: Date;
  endUtc: Date;
  candidate: Person;
  client: Person;
  teams: boolean;
  timeZone?: string | null;
  uid?: string;
  url?: string | null;
}) {
  const zone = interviewZone(p.timeZone);
  const organiser = process.env.MS_ORGANISER!;
  const ev = await graph<{ id: string; onlineMeeting?: { joinUrl?: string } }>(
    `/users/${encodeURIComponent(organiser)}/events`,
    {
      method: 'POST',
      body: JSON.stringify({
        subject: p.subject,
        body: { contentType: 'HTML', content: p.html },
        start: { dateTime: graphDateTime(p.startUtc, zone.iana), timeZone: zone.windows },
        end: { dateTime: graphDateTime(p.endUtc, zone.iana), timeZone: zone.windows },
        attendees: [
          { emailAddress: { address: p.candidate.email, name: p.candidate.name }, type: 'required' },
          { emailAddress: { address: p.client.email, name: p.client.name }, type: 'required' },
        ],
        isOnlineMeeting: p.teams,
        ...(p.teams ? { onlineMeetingProvider: 'teamsForBusiness' } : {}),
        allowNewTimeProposals: false,
      }),
    },
  );
  const ics = buildInterviewIcs({
    uid: p.uid || `${ev.id}@cobbabot.com.au`,
    summary: p.subject,
    description: p.description,
    start: p.startUtc,
    end: p.endUtc,
    timeZone: zone.iana,
    organizerEmail: organiser,
    organizerName: 'Cobba Hire',
    attendees: [p.candidate, p.client],
    url: p.url,
  });
  try {
    await graph(`/users/${encodeURIComponent(organiser)}/events/${ev.id}/attachments`, {
      method: 'POST',
      body: JSON.stringify({
        '@odata.type': '#microsoft.graph.fileAttachment',
        name: 'interview.ics',
        contentType: 'text/calendar; method=REQUEST; charset=UTF-8',
        contentBytes: Buffer.from(ics, 'utf8').toString('base64'),
      }),
    });
  } catch (error) {
    console.error(error);
  }
  return { eventId: ev.id, joinUrl: ev.onlineMeeting?.joinUrl ?? null };
}

export async function cancelInterviewEvent(eventId: string, comment: string) {
  await graph(`/users/${encodeURIComponent(process.env.MS_ORGANISER!)}/events/${eventId}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  });
}

/** Sends an email from hello@cobbabot.com.au. Optional cc is copied on the same message. */
export async function sendEmail(to: Person, subject: string, html: string, cc: Person[] = []) {
  await graph(`/users/${encodeURIComponent(process.env.MS_ORGANISER!)}/sendMail`, {
    method: 'POST',
    body: JSON.stringify({
      message: {
        subject,
        body: { contentType: 'HTML', content: html },
        toRecipients: [{ emailAddress: { address: to.email, name: to.name } }],
        ccRecipients: cc.map((person) => ({ emailAddress: { address: person.email, name: person.name } })),
      },
      saveToSentItems: true,
    }),
  });
}

/**
 * Optional: busy times in the client's own Outlook, so the booking screen can cross them out.
 * Only works once the client's Microsoft 365 admin has consented to the Cobba app (customers.ms_tenant_id set).
 * Without it the client simply picks any time.
 */
export async function getBusy(p: { tenantId: string; email: string; fromUtc: Date; toUtc: Date }) {
  type R = { value: { scheduleItems: { status: string; start: { dateTime: string }; end: { dateTime: string } }[] }[] };
  const r = await graph<R>(`/users/${encodeURIComponent(p.email)}/calendar/getSchedule`, {
    tenant: p.tenantId,
    method: 'POST',
    headers: { Prefer: 'outlook.timezone="UTC"' },
    body: JSON.stringify({
      schedules: [p.email],
      startTime: { dateTime: p.fromUtc.toISOString().slice(0, 19), timeZone: 'UTC' },
      endTime: { dateTime: p.toUtc.toISOString().slice(0, 19), timeZone: 'UTC' },
      availabilityViewInterval: 30,
    }),
  });
  return (r.value[0]?.scheduleItems ?? [])
    .filter((i) => i.status !== 'free')
    .map((i) => ({ start: new Date(i.start.dateTime + 'Z'), end: new Date(i.end.dateTime + 'Z') }));
}
