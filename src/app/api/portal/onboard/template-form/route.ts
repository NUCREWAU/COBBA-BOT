import { requireMember } from '@/lib/hire/session';
import { scanTemplateForm } from '@/lib/hire/template-scan';
import { writeTemplateFormFile } from '@/lib/hire/template-form-store';

export async function POST(request: Request) {
  const me = await requireMember();
  if (me.role === 'viewer') return Response.json({ error: 'You need manager access to scan a form.' }, { status: 403 });
  const form = await request.formData();
  const templateId = String(form.get('templateId') ?? '');
  const itemId = String(form.get('itemId') ?? '');
  const file = form.get('file');
  if (!templateId || !itemId) return Response.json({ error: 'Pick the checklist item for this form.' }, { status: 400 });
  if (!(file instanceof File) || file.size < 1) return Response.json({ error: 'Drop a PDF or DOCX form.' }, { status: 400 });
  if (file.size > 8_000_000) return Response.json({ error: 'The form must be under 8 MB.' }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    const scanned = await scanTemplateForm(file.name, bytes);
    await writeTemplateFormFile(me.customerId, templateId, itemId, bytes, file.type || (file.name.toLowerCase().endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf'));
    return Response.json(scanned);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'The form could not be scanned.' }, { status: 400 });
  }
}
