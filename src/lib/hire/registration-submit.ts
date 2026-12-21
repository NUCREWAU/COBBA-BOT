import 'server-only';

import { sendEmail } from './integrations/graph';
import { sendSms } from './integrations/sms';
import { checkRegistration, chaseSms, type RegistrationDoc } from './registration-check';
import { readRegisterByToken, writeRegisterRecord } from './registration-store';
import { safeOrigin } from '@/lib/http/origin';

export async function submitRegistration(token: string, docs: RegistrationDoc[]) {
  const record = await readRegisterByToken(token);
  if (!record) return { ok: false, error: 'This registration link is not active.' };
  const issues = checkRegistration(record.template, docs);
  const origin = await safeOrigin();
  const link = `${origin}/onboard/register/${token}`;
  let chaseText: string | null = null;
  if (issues.length > 0 && record.template.chaseMissingDocs !== false) {
    chaseText = chaseSms(record.firstName, issues[0], link);
    if (record.mobile) {
      try { await sendSms(record.mobile, chaseText); } catch { /* Demo and local review still record the chase. */ }
    }
    if (record.email) {
      try {
        await sendEmail({ name: record.firstName, email: record.email }, 'Please upload the missing onboarding document', `<p>${chaseText}</p>`);
      } catch { /* SMS remains the primary chase. */ }
    }
  }
  await writeRegisterRecord({
    ...record,
    docs,
    issues,
    lastChaseAt: chaseText ? new Date().toISOString() : record.lastChaseAt,
    lastChaseText: chaseText ?? record.lastChaseText,
  });
  if (issues.length > 0) {
    return { ok: false, error: issues.map((issue) => issue.detail).join(' '), chased: Boolean(chaseText), link };
  }
  return { ok: true, message: 'Registration documents received.' };
}
