import 'server-only';

/**
 * SMS through Kudosity using COBBA'S OWN API key (env KUDOSITY_*).
 * Never use or change NUCREW's existing Kudosity key, numbers or settings.
 * Cobba never phones anyone: SMS and email only.
 * Endpoint and field names follow Kudosity's v1 (TransmitSMS) API. Check them against Kudosity's docs before go-live.
 */
const BASE = 'https://api.transmitsms.com';

export async function sendSms(to: string, message: string) {
  const auth = Buffer.from(`${process.env.KUDOSITY_API_KEY}:${process.env.KUDOSITY_API_SECRET}`).toString('base64');
  const callback = `${process.env.NEXT_PUBLIC_SITE_URL}/api/sms/inbound?key=${encodeURIComponent(process.env.SMS_WEBHOOK_SECRET!)}`;
  const res = await fetch(`${BASE}/send-sms.json`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ to: toE164(to), message, from: process.env.KUDOSITY_FROM!, reply_callback: callback }),
    cache: 'no-store',
  });
  const j = (await res.json().catch(() => ({}))) as { message_id?: number; error?: { code: string; description: string } };
  if (!res.ok || (j.error && j.error.code !== 'SUCCESS')) throw new Error(`SMS failed: ${j.error?.description ?? res.status}`);
  return String(j.message_id ?? '');
}

/** Australian mobiles to international format: 0412 345 678 -> 61412345678 */
export function toE164(mobile: string) {
  const d = mobile.replace(/\D/g, '');
  if (d.startsWith('61')) return d;
  if (d.startsWith('0')) return '61' + d.slice(1);
  return d;
}

export type Reply = 'YES' | 'NO' | 'STOP' | 'OTHER';
export function readReply(text: string): Reply {
  const t = text.trim().toUpperCase().replace(/[^A-Z ]/g, '');
  if (/^(STOP|UNSUBSCRIBE|OPT ?OUT)\b/.test(t)) return 'STOP';
  if (/^(Y|YES|YEP|YEAH|YES PLEASE|CONFIRM|CONFIRMED|OK|OKAY)\b/.test(t)) return 'YES';
  if (/^(N|NO|NOPE|CANT|CANNOT|CAN NOT)\b/.test(t)) return 'NO';
  return 'OTHER';
}
