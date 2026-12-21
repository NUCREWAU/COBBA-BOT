import { NextResponse, type NextRequest } from 'next/server';
import { createAdmin } from '@/lib/hire/admin';
import { readReply, toE164 } from '@/lib/hire/integrations/sms';
import { confirmInterview, requestReschedule } from '@/lib/hire/interviews';
import { sendEmail } from '@/lib/hire/integrations/graph';
import { hireSchemaReady } from '@/lib/hire/admin';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';

/**
 * Candidate replies to Cobba's own Kudosity number arrive here (reply_callback set on every send).
 * YES -> Teams invite from hello@cobbabot.com.au, client copied in. NO -> link to pick another time. STOP -> never message again.
 */
async function handle(req: NextRequest) {
  if (req.nextUrl.searchParams.get('key') !== process.env.SMS_WEBHOOK_SECRET) return new NextResponse('Forbidden', { status: 403 });
  // Live mobilisation candidates share no Hire schema. Do not read that table from this route.
  if (hireDemoEnabled() || !(await hireSchemaReady())) return NextResponse.json({ ok: true, skipped: true });
  const params = new URLSearchParams(req.nextUrl.search);
  if (req.method === 'POST') {
    const ct = req.headers.get('content-type') ?? '';
    if (ct.includes('application/json')) Object.entries((await req.json()) as Record<string, string>).forEach(([k, v]) => params.set(k, String(v)));
    else (await req.formData()).forEach((v, k) => params.set(k, String(v)));
  }
  const mobile = params.get('mobile') ?? params.get('msisdn') ?? params.get('from') ?? '';
  const text = params.get('response') ?? params.get('message') ?? params.get('body') ?? '';
  if (!mobile || !text) return NextResponse.json({ ok: true, ignored: true });

  const db = createAdmin();
  // Mobiles are stored in international format (61412345678). See toE164.
  const { data: cand } = await db.from('hire_candidates').select('id, first_name, last_initial').eq('mobile', toE164(mobile)).limit(1).maybeSingle();
  if (!cand) return NextResponse.json({ ok: true, unknown: true });

  const reply = readReply(text);
  // The most recent interview waiting on this candidate
  const { data: ivs } = await db.from('interviews')
    .select('id, customer_id, vacancy_candidate_id, vacancy_candidates!inner(candidate_id, vacancy_id)')
    .eq('vacancy_candidates.candidate_id', cand.id).eq('status', 'proposed')
    .order('created_at', { ascending: false }).limit(1);
  const iv = ivs?.[0];
  await db.from('messages').insert({ candidate_id: cand.id, interview_id: iv?.id ?? null, channel: 'sms', direction: 'in', body: text });

  if (reply === 'STOP') {
    await db.from('hire_candidates').update({ opted_out: true }).eq('id', cand.id);
    return NextResponse.json({ ok: true });
  }
  if (!iv) return NextResponse.json({ ok: true, noInterview: true });
  if (reply === 'YES') await confirmInterview(iv.id);
  else if (reply === 'NO') await requestReschedule(iv.id);
  else {
    // Anything else (a question, "call me") goes to a person. Cobba never phones.
    const vc = (Array.isArray(iv.vacancy_candidates) ? iv.vacancy_candidates[0] : iv.vacancy_candidates) as { vacancy_id: string };
    await db.from('activity').insert({ customer_id: iv.customer_id, vacancy_id: vc.vacancy_id, visible_to_client: false, text: `${cand.first_name} ${cand.last_initial}. replied "${text.slice(0, 140)}". Needs a person.` });
    if (process.env.TEAM_ALERT_EMAIL) await sendEmail({ name: 'NUCREW team', email: process.env.TEAM_ALERT_EMAIL }, `Reply needs a person: ${cand.first_name} ${cand.last_initial}.`, `<p>${cand.first_name} replied to an interview time: "${text}"</p>`).catch(console.error);
  }
  return NextResponse.json({ ok: true, reply });
}

export const GET = handle;
export const POST = handle;
