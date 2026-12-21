function esc(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function shell(title: string, body: string) {
  return `<!DOCTYPE html>
<html lang="en-AU">
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#161616;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr>
          <td style="background:#050505;color:#ffffff;padding:28px 32px;">
            <div style="font-size:13px;letter-spacing:.22em;font-weight:700;">COBBA BOT</div>
            <div style="font-size:22px;font-weight:700;margin-top:10px;">${esc(title)}</div>
          </td>
        </tr>
        <tr><td style="padding:28px 32px;line-height:1.5;">${body}</td></tr>
        <tr>
          <td style="padding:16px 32px 24px;color:#777;font-size:12px;">COBBA BOT · POWERED BY NUCREW</td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function approvalRequestEmailHtml(input: {
  companyName: string;
  abn: string;
  plan: string;
  hiringManager: string;
  mobilisationContact: string;
  approveUrl: string;
}) {
  return shell('Customer set-up ready for approval', `
    <p style="margin:0 0 12px;"><b>${esc(input.companyName)}</b> has completed all 6 Customer set-up steps and is waiting for approval.</p>
    <p style="margin:0 0 8px;">ABN: ${esc(input.abn)}</p>
    <p style="margin:0 0 8px;">Stripe plan: ${esc(input.plan)}</p>
    <p style="margin:0 0 8px;">Hiring Manager: ${esc(input.hiringManager)}</p>
    <p style="margin:0 0 16px;">Mobilisation Contact: ${esc(input.mobilisationContact)}</p>
    <p style="margin:0 0 16px;"><a href="${esc(input.approveUrl)}" style="display:inline-block;background:#f26b1d;color:#050505;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:999px;">Approve this account</a></p>
    <p style="margin:0;color:#555;">The portal stays locked until an authorised person at hello@cobbabot.com.au approves it.</p>
  `);
}

export function accountApprovedEmailHtml(companyName: string) {
  return shell('Your COBBA BOT portal is approved', `
    <p style="margin:0 0 12px;">Hello ${esc(companyName)},</p>
    <p style="margin:0 0 12px;">Your COBBA BOT account has been approved. The portal is now unlocked.</p>
    <p style="margin:0;">You can sign in and use Cobba Hire, Cobba Onboard, Cobba Pay and Settings.</p>
  `);
}
