import { requireMember } from '@/lib/hire/session';
import { applyDiscountCode, clearAppliedDiscount, readAppliedDiscount } from '@/lib/hire/discount-codes';

export async function GET() {
  const me = await requireMember();
  return Response.json({ discount: await readAppliedDiscount(me.customerId) });
}

export async function POST(request: Request) {
  const me = await requireMember();
  if (me.role === 'viewer') return Response.json({ error: 'You need manager access to apply a discount code.' }, { status: 403 });
  const body = (await request.json().catch(() => null)) as { code?: string } | null;
  const discount = await applyDiscountCode(me.customerId, String(body?.code ?? ''));
  if (!discount) return Response.json({ error: 'Discount code not recognised' }, { status: 400 });
  return Response.json({ discount });
}

export async function DELETE() {
  const me = await requireMember();
  if (me.role === 'viewer') return Response.json({ error: 'You need manager access to remove a discount code.' }, { status: 403 });
  await clearAppliedDiscount(me.customerId);
  return Response.json({ discount: null });
}
