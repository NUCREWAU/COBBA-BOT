import { requireMember } from '@/lib/hire/session';
import { parseCvFile } from '@/lib/hire/cv-parse';
import { cvContentType, isCvFileName, savePendingCv } from '@/lib/hire/onboard-cv-store';

export async function POST(request: Request) {
  const me = await requireMember();
  if (me.role === 'viewer') return Response.json({ error: 'You need manager access to add a new hire.' }, { status: 403 });
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File) || file.size < 1) return Response.json({ error: 'Drop a PDF, DOCX or DOC CV.' }, { status: 400 });
  if (!isCvFileName(file.name)) return Response.json({ error: 'Use a PDF, DOCX or DOC CV.' }, { status: 400 });
  if (file.size > 8_000_000) return Response.json({ error: 'The CV must be under 8 MB.' }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const parsed = await parseCvFile(file.name, bytes);
  const uploadId = crypto.randomUUID();
  await savePendingCv(me.customerId, uploadId, {
    fileName: file.name,
    contentType: cvContentType(file.name, file.type),
    bytes,
  });
  return Response.json({ ...parsed, uploadId, fileName: file.name });
}
