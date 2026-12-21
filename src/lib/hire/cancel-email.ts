import { fmtDate } from './format';

function esc(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function cancellationEmailHtml(input: {
  companyName: string;
  periodEnd: string;
  billingEmail: string;
}) {
  const end = fmtDate(input.periodEnd, 'Australia/Perth');
  return `<!DOCTYPE html>
<html lang="en-AU">
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#161616;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr>
          <td style="background:#050505;color:#ffffff;padding:28px 32px;">
            <div style="font-size:13px;letter-spacing:.22em;font-weight:700;">COBBA BOT</div>
            <div style="font-size:22px;font-weight:700;margin-top:10px;">Cancellation confirmed</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;line-height:1.5;">
            <p style="margin:0 0 12px;">Hello ${esc(input.companyName)},</p>
            <p style="margin:0 0 12px;">Your COBBA BOT subscription is set to end on <b>${esc(end)}</b> AWST.</p>
            <p style="margin:0 0 12px;">You keep full portal access until the end of your current billing period, and no further monthly charges will be made.</p>
            <p style="margin:0 0 12px;">You can reactivate anytime from Customer Set-up in your portal.</p>
            <p style="margin:0;color:#555;">This confirmation was sent to ${esc(input.billingEmail)}.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 32px 24px;color:#777;font-size:12px;">COBBA BOT · POWERED BY NUCREW · Cancel anytime from Customer Set-up in your portal.</td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function cancellationMessage(periodEnd: string, billingEmail: string) {
  const end = fmtDate(periodEnd, 'Australia/Perth');
  return `Your COBBA BOT subscription is set to end on ${end}. You'll keep full access until the end of your current billing period, and no further monthly charges will be made. We've emailed this confirmation to ${billingEmail}. Thank you for your feedback.`;
}
