import { requireMember } from '@/lib/hire/session';
import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { writePayMaster } from '@/lib/hire/pay-pack-store';
import { isPayrollDocKind, scanPayrollTemplate } from '@/lib/hire/payroll-templates';

export async function POST(request: Request) {
  await requireNucrewTeam();
  const me = await requireMember();
  const form = await request.formData();
  const kind = String(form.get('kind') ?? '');
  const file = form.get('file');
  if (!isPayrollDocKind(kind)) return Response.json({ error: 'Choose the payroll document this file replaces.' }, { status: 400 });
  if (!(file instanceof File) || file.size < 1) return Response.json({ error: 'Drop a PDF or DOCX document.' }, { status: 400 });
  if (file.size > 8_000_000) return Response.json({ error: 'The document must be under 8 MB.' }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    const fields = await scanPayrollTemplate(file.name, bytes);
    const contentType = file.type || (file.name.toLowerCase().endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf');
    await writePayMaster(me.customerId, kind, bytes, {
      fileName: file.name,
      mode: 'esign',
      fields,
      savedAt: new Date().toISOString(),
      contentType,
      active: false,
    });
    return Response.json({ fileName: file.name, fields });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'The document could not be scanned.' }, { status: 400 });
  }
}
