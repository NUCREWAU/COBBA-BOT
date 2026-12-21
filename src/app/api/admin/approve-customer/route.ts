import { createAdmin } from '@/lib/hire/admin';
import { approvalSigner, verifyApprovalSignature } from '@/lib/hire/approval';
import { accountApprovedEmailHtml } from '@/lib/hire/approval-email';
import { sendEmail } from '@/lib/hire/integrations/graph';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';

const CUSTOMER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function page(title: string, message: string, status = 200) {
  return new Response(`<!DOCTYPE html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
<body style="margin:0;background:#050505;color:#f5f5f5;font-family:Arial,Helvetica,sans-serif;">
  <main style="max-width:640px;margin:48px auto;padding:0 20px;">
    <div style="letter-spacing:.18em;font-size:13px;font-weight:700;">COBBA BOT</div>
    <h1 style="font-size:28px;margin:16px 0 12px;">${title}</h1>
    <p style="line-height:1.5;color:#d4d4d4;">${message}</p>
  </main>
</body></html>`, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

async function approve(request: Request) {
  if (hireDemoEnabled()) return page('Demo mode', 'Account approval is not applied in the demo portal.', 400);
  const url = new URL(request.url);
  const id = url.searchParams.get('id') || '';
  const sig = url.searchParams.get('sig');
  if (!CUSTOMER_ID.test(id) || !verifyApprovalSignature(id, sig)) {
    return page('Approval link not valid', 'This approval link is missing or the signature does not match.', 403);
  }

  const db = createAdmin();
  const { data: customer, error } = await db.from('customers').select('id, name, billing_email, approval_status, account_approved_at').eq('id', id).maybeSingle();
  if (error || !customer) return page('Customer not found', 'That customer account could not be found.', 404);

  if (customer.approval_status !== 'approved' || !customer.account_approved_at) {
    const { error: updateError } = await db.from('customers').update({
      approval_status: 'approved',
      account_approved_at: new Date().toISOString(),
      account_approved_by: approvalSigner(),
    }).eq('id', id);
    if (updateError) return page('Could not approve', 'The account could not be marked approved.', 500);
  }

  const recipients = new Map<string, string>();
  if (customer.billing_email) recipients.set(customer.billing_email, customer.name);
  const { data: admin } = await db.from('customer_members').select('email, full_name').eq('customer_id', id).eq('role', 'admin').limit(1).maybeSingle();
  if (admin?.email) recipients.set(admin.email, admin.full_name || customer.name);
  const html = accountApprovedEmailHtml(customer.name);
  for (const [email, name] of recipients) {
    await sendEmail({ name, email }, 'Your COBBA BOT portal is approved', html).catch(console.error);
  }

  return page('Account approved', `${customer.name} is approved. The COBBA BOT portal is unlocked, and the client has been emailed.`);
}

export async function GET(request: Request) {
  return approve(request);
}

export async function POST(request: Request) {
  return approve(request);
}
