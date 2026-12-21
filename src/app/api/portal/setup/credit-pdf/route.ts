import { requireMember } from '@/lib/hire/session';
import { readCreditPdf, readSetupRecord } from '@/lib/hire/setup-docs';

export async function GET() {
  const me = await requireMember();
  const record = await readSetupRecord(me.customerId);
  if (!record.creditPdfStored) return new Response('Not found.', { status: 404 });
  const bytes = await readCreditPdf(me.customerId);
  if (!bytes) return new Response('Not found.', { status: 404 });
  const filename = (record.creditPdfName || 'credit-application.pdf').replace(/[^\w.\- ]+/g, '');
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
