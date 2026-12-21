import { fmtDate } from '@/lib/hire/format';
import { notifyPayPackSigned, routeSignedPayrollDocument } from '@/lib/hire/pay-pack-actions';
import { stampPayPackPdf } from '@/lib/hire/pay-pack-pdf';
import { readPayPackPdf, readPaySignRecord, writePayPackPdf, writePayPackSend, writePaySignRecord } from '@/lib/hire/pay-pack-store';

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const record = await readPaySignRecord(token);
  if (!record) return Response.json({ error: 'This signing link is not active.' }, { status: 404 });
  if (record.status === 'signed') return Response.json({ ok: true, message: 'This document is already signed.' });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: 'That signature could not be read.' }, { status: 400 });
  }
  const kind = String(form.get('signatureKind') ?? 'typed');
  const typed = String(form.get('signatureText') ?? '').trim();
  const png = String(form.get('signaturePng') ?? '').trim();
  const name = kind === 'drawn' ? (typed || record.candidateName) : typed;
  if (kind === 'drawn' ? png.length < 32 : name.length < 2) {
    return Response.json({ error: 'Add a typed or drawn signature.' }, { status: 400 });
  }
  const original = await readPayPackPdf(record.customerId, token);
  if (!original) return Response.json({ error: 'The e-sign document could not be opened.' }, { status: 404 });
  const signedAt = new Date().toISOString();
  const stamped = await stampPayPackPdf(original, record, {
    name,
    at: `${fmtDate(signedAt, 'Australia/Perth')}`,
    png: kind === 'drawn' ? png : null,
  });
  await writePayPackPdf(record.customerId, token, stamped);
  const signed = { ...record, status: 'signed' as const, signedAt, signatureName: name };
  await writePaySignRecord(signed);
  await writePayPackSend(record.customerId, record.workerId, record.kind, {
    token,
    status: 'signed',
    sentAt: record.sentAt,
    signedAt,
    to: record.candidateEmail,
  });
  await notifyPayPackSigned(record);
  await routeSignedPayrollDocument(record);
  return Response.json({ ok: true, message: `${record.title} signed. Thank you.` });
}
