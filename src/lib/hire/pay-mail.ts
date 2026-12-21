import 'server-only';

import { mkdir, writeFile } from 'node:fs/promises';
import { hireDemoEnabled } from './demo-flag';
import { sendEmail } from './integrations/graph';

/** Internal Cobba Pay quote and new-starter alerts. */
export const PAYROLL_INBOX = { name: 'NUCREW Payroll', email: 'payroll@nucrew.com.au' };

/** Internal payment receipts and Stripe remittances. */
export const ACCOUNTS_INBOX = { name: 'NUCREW Accounts', email: 'accounts@nucrew.com.au' };

export function payAlertHtml(lines: string[]) {
  return lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('');
}

export function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export async function sendPayrollAlert(subject: string, lines: string[]) {
  if (hireDemoEnabled()) {
    await mkdir('/tmp/cobba-payroll-alerts', { recursive: true });
    await writeFile('/tmp/cobba-payroll-alerts/latest.json', JSON.stringify({
      to: PAYROLL_INBOX.email,
      subject,
      lines,
      html: payAlertHtml(lines),
      at: new Date().toISOString(),
    }, null, 2));
  }
  await sendEmail(PAYROLL_INBOX, subject, payAlertHtml(lines));
}

export async function sendAccountsRemittance(subject: string, html: string) {
  await sendEmail(ACCOUNTS_INBOX, subject, html);
}
