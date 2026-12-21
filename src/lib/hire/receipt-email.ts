import { fmtDate } from './format';
import { audCents } from './plans';

export type ReceiptEmail = {
  companyName: string;
  abn: string | null;
  billingEmail: string;
  receiptNumber: string;
  paidAt: string;
  description: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  subtotalCents: number;
  gstCents: number;
  totalCents: number;
  paymentMethod: string | null;
  pdfUrl?: string | null;
  hostedUrl?: string | null;
};

function esc(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function awst(value: string) {
  return `${fmtDate(value, 'Australia/Perth')} AWST`;
}

/** COBBA BOT tax invoice and payment receipt. Dates are DD/MM/YYYY in AWST. */
export function receiptEmailHtml(receipt: ReceiptEmail) {
  const period = receipt.periodStart && receipt.periodEnd
    ? `${fmtDate(receipt.periodStart, 'Australia/Perth')} to ${fmtDate(receipt.periodEnd, 'Australia/Perth')}`
    : '';
  const pdf = receipt.pdfUrl || receipt.hostedUrl;
  return `<!DOCTYPE html>
<html lang="en-AU">
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#161616;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr>
          <td style="background:#050505;color:#ffffff;padding:28px 32px;">
            <div style="font-size:13px;letter-spacing:.22em;font-weight:700;">COBBA BOT</div>
            <div style="font-size:22px;font-weight:700;margin-top:10px;">TAX INVOICE / PAYMENT RECEIPT</div>
            <div style="display:inline-block;margin-top:12px;background:#43d9a3;color:#050505;font-size:12px;font-weight:700;border-radius:999px;padding:5px 12px;">Paid</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;">
            <p style="margin:0 0 6px;"><b>${esc(receipt.companyName)}</b></p>
            <p style="margin:0 0 6px;color:#555;">ABN ${esc(receipt.abn || 'not on file')}</p>
            <p style="margin:0 0 18px;color:#555;">${esc(receipt.billingEmail)}</p>
            <p style="margin:0 0 4px;">Receipt ${esc(receipt.receiptNumber)}</p>
            <p style="margin:0 0 22px;">Payment date ${esc(awst(receipt.paidAt))}</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid #e6e6e6;">${esc(receipt.description)}${period ? `<div style="color:#666;font-size:13px;margin-top:4px;">Billing period ${esc(period)}</div>` : ''}</td>
                <td style="padding:10px 0;border-bottom:1px solid #e6e6e6;text-align:right;">${esc(audCents(receipt.subtotalCents))}</td>
              </tr>
              <tr><td style="padding:10px 0;color:#555;">Subtotal (ex GST)</td><td style="padding:10px 0;text-align:right;">${esc(audCents(receipt.subtotalCents))}</td></tr>
              <tr><td style="padding:10px 0;color:#555;">GST (10%)</td><td style="padding:10px 0;text-align:right;">${esc(audCents(receipt.gstCents))}</td></tr>
              <tr><td style="padding:12px 0;font-weight:700;">Total Paid (AUD)</td><td style="padding:12px 0;text-align:right;font-weight:700;">${esc(audCents(receipt.totalCents))}</td></tr>
            </table>
            <p style="margin:18px 0 0;color:#555;">Payment method on file: ${esc(receipt.paymentMethod || 'Saved with Stripe')}</p>
            ${pdf ? `<p style="margin:22px 0 0;"><a href="${esc(pdf)}" style="display:inline-block;background:#050505;color:#ffffff;text-decoration:none;border-radius:999px;padding:11px 18px;font-weight:700;">View or download receipt</a></p>` : ''}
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
