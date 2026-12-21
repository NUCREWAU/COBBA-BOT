import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

const APPROVER = 'hello@cobbabot.com.au';

export function approvalInbox() {
  return (process.env.APPROVAL_EMAIL || APPROVER).trim() || APPROVER;
}

export function approvalSigner() {
  return APPROVER;
}

function signingSecret() {
  return process.env.APPROVAL_SIGNING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
}

export function signApproval(customerId: string) {
  const secret = signingSecret();
  if (!secret) return null;
  return createHmac('sha256', secret).update(`approve-customer:${customerId}`).digest('hex');
}

export function verifyApprovalSignature(customerId: string, signature: string | null) {
  const expected = signApproval(customerId);
  if (!expected || !signature) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(signature);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function approvalLink(origin: string, customerId: string) {
  const sig = signApproval(customerId);
  if (!sig) return null;
  const url = new URL('/api/admin/approve-customer', origin);
  url.searchParams.set('id', customerId);
  url.searchParams.set('sig', sig);
  return url.toString();
}
