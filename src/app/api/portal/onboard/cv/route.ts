import { requireMember } from '@/lib/hire/session';
import { readOnboardCv } from '@/lib/hire/onboard-cv-store';

export async function GET(request: Request) {
  const me = await requireMember();
  const url = new URL(request.url);
  const personId = url.searchParams.get('person')?.trim() ?? '';
  if (!personId) return new Response('Not found.', { status: 404 });
  const file = await readOnboardCv(me.customerId, personId);
  if (!file) return new Response('Not found.', { status: 404 });
  const download = url.searchParams.get('download') === '1';
  const safeName = file.fileName.replace(/[^A-Za-z0-9._-]+/g, '-') || 'CV.pdf';
  return new Response(Buffer.from(file.bytes), {
    headers: {
      'Content-Type': file.contentType,
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${safeName}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
