import 'server-only';
import { createAdmin } from './admin';
import { createInterviewEvent, sendEmail } from './integrations/graph';
import { sendSms } from './integrations/sms';
import { msg, inviteHtml } from './messages';
import { interviewSlot, interviewZone } from './interview-time';

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL!;

/** Loads everything needed to message both sides about one interview. Service role. */
export async function loadInterview(id: string) {
  const db = createAdmin();
  const { data, error } = await db.from('interviews')
    .select('*, customers(name, timezone), vacancy_candidates(id, candidate_id, hire_candidates(id, first_name, last_initial, mobile, email, opted_out), vacancies(id, title, hire_sites(name)))')
    .eq('id', id).single();
  if (error || !data) throw new Error('Interview not found');
  const vc = data.vacancy_candidates;
  const cand = vc.hire_candidates;
  const vac = vc.vacancies;
  const { data: booker } = await db.from('customer_members')
    .select('full_name, email, mobile').eq('customer_id', data.customer_id)
    .eq('user_id', data.booked_by).maybeSingle();
  return {
    db, row: data,
    tz: interviewZone(typeof data.timezone === 'string' ? data.timezone : '').iana,
    customerName: data.customers.name as string,
    candidate: cand as { id: string; first_name: string; last_initial: string; mobile: string | null; email: string | null; opted_out: boolean },
    vacancy: { id: vac.id as string, title: vac.title as string, site: (vac.hire_sites?.name ?? '') as string },
    client: (booker ?? { full_name: 'Hiring manager', email: '', mobile: null }) as { full_name: string; email: string; mobile: string | null },
  };
}

/** Candidate said YES: Teams (or phone) invite from hello@cobbabot.com.au to the candidate, client copied in. */
export async function confirmInterview(id: string) {
  const it = await loadInterview(id);
  if (it.row.status === 'confirmed') return;
  const candName = `${it.candidate.first_name} ${it.candidate.last_initial}.`;
  const slot = interviewSlot(it.row.starts_at, it.tz);
  const clientFirst = it.client.full_name.split(' ')[0];
  let eventId: string | null = null, joinUrl: string | null = null;
  if (it.candidate.email && it.client.email) {
    const ev = await createInterviewEvent({
      subject: `Interview: ${it.vacancy.title} · ${candName} and ${it.customerName}`,
      html: inviteHtml({ clientFirst, candidateName: candName, role: it.vacancy.title, site: it.vacancy.site, slot, mode: it.row.mode, candidateMobile: it.candidate.mobile }),
      description: `Interview for ${it.vacancy.title} at ${it.vacancy.site}. When: ${slot}.`,
      startUtc: new Date(it.row.starts_at), endUtc: new Date(it.row.ends_at),
      candidate: { name: candName, email: it.candidate.email }, client: { name: it.client.full_name, email: it.client.email },
      teams: it.row.mode === 'teams',
      timeZone: it.tz,
      uid: `${it.row.id}@cobbabot.com.au`,
      url: it.row.teams_join_url,
    });
    eventId = ev.eventId; joinUrl = ev.joinUrl;
  }
  await it.db.from('interviews').update({ status: 'confirmed', graph_event_id: eventId, teams_join_url: joinUrl }).eq('id', id);
  await it.db.from('vacancy_candidates').update({ stage: 'interview', updated_at: new Date().toISOString() }).eq('id', it.row.vacancy_candidate_id);
  await it.db.from('vacancies').update({ status: 'interview' }).eq('id', it.vacancy.id).in('status', ['searching', 'shortlist']);
  if (it.candidate.mobile && !it.candidate.opted_out) {
    const body = msg.interviewBooked(it.row.mode === 'teams' ? 'Teams' : 'phone');
    const pid = await sendSms(it.candidate.mobile, body);
    await it.db.from('messages').insert({ candidate_id: it.candidate.id, interview_id: id, channel: 'sms', direction: 'out', body, provider_id: pid });
  }
  await it.db.from('activity').insert({ customer_id: it.row.customer_id, vacancy_id: it.vacancy.id, text: `${candName} confirmed the interview: ${slot}. Invite sent from hello@cobbabot.com.au.` });
}

/** Candidate said NO: send them a link to choose another time, and alert the client. */
export async function requestReschedule(id: string) {
  const it = await loadInterview(id);
  await it.db.from('interviews').update({ status: 'reschedule_requested' }).eq('id', id);
  const link = `${SITE()}/i/${it.row.reschedule_token}`;
  const candName = `${it.candidate.first_name} ${it.candidate.last_initial}.`;
  if (it.candidate.mobile && !it.candidate.opted_out) {
    const body = msg.interviewPickAnother(it.candidate.first_name, link);
    await sendSms(it.candidate.mobile, body);
    await it.db.from('messages').insert({ candidate_id: it.candidate.id, interview_id: id, channel: 'sms', direction: 'out', body });
  }
  const portal = `${SITE()}/portal/hire/interviews`;
  if (it.client.email) await sendEmail({ name: it.client.full_name, email: it.client.email }, `${candName} would like another time`, `<p>${msg.clientDeclined(candName, portal)}</p>`);
  await it.db.from('activity').insert({ customer_id: it.row.customer_id, vacancy_id: it.vacancy.id, text: `${candName} asked for another time. Link sent to choose one.` });
}
