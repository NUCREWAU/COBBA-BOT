import { readPayPackPdf, readPaySignRecord } from '@/lib/hire/pay-pack-store';

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const record = await readPaySignRecord(token);
  if (!record) return new Response('This signing link is not active.', { status: 404 });
  const pdf = await readPayPackPdf(record.customerId, token);
  if (!pdf) return new Response('The e-sign document could not be opened.', { status: 404 });
  return new Response(pdf, {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `inline; filename="${record.title.replace(/[^a-zA-Z0-9]+/g, '-')}.pdf"`,
      'cache-control': 'no-store',
    },
  });
}
