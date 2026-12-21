import { requireMember } from '@/lib/hire/session';
import { isNucrewAdmin } from '@/lib/hire/nucrew';
import { isPayPackKind } from '@/lib/hire/pay-pack';
import { writePayMaster } from '@/lib/hire/pay-pack-store';
import { scanTemplateForm } from '@/lib/hire/template-scan';

export async function POST(request: Request) {
  const me = await requireMember();
  const form = await request.formData();
  if (!isNucrewAdmin(me, String(form.get('nucrew') ?? '') === '1')) {
    return Response.json({ error: 'Only NUCREW admin can upload Cobba Pay masters.' }, { status: 403 });
  }
  const kind = String(form.get('kind') ?? '');
  const file = form.get('file');
  if (!isPayPackKind(kind)) return Response.json({ error: 'Pick Letter of Offer, Employment Contract, WHS Induction, or Authority to Deduct Form.' }, { status: 400 });
  if (!(file instanceof File) || file.size < 1) return Response.json({ error: 'Drop a PDF or DOCX master.' }, { status: 400 });
  if (file.size > 8_000_000) return Response.json({ error: 'The master must be under 8 MB.' }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    const scanned = await scanTemplateForm(file.name, bytes);
    const contentType = file.type || (file.name.toLowerCase().endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf');
    await writePayMaster(me.customerId, kind, bytes, {
      fileName: scanned.fileName,
      mode: scanned.mode,
      fields: scanned.fields,
      savedAt: new Date().toISOString(),
      contentType,
    });
    return Response.json(scanned);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'The master could not be scanned.' }, { status: 400 });
  }
}
