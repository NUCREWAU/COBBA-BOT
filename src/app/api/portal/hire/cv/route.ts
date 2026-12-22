import { requireMember } from '@/lib/hire/session';
import { readCandidateCvFile } from '@/lib/hire/cv-file';

export async function GET(request: Request) {
  const me = await requireMember();
  const url = new URL(request.url);
  const candidateId = url.searchParams.get('candidate')?.trim() ?? '';
  if (!candidateId) return new Response('Not found.', { status: 404 });
  const file = await readCandidateCvFile(me.customerId, candidateId);
  if (!file) return new Response('Not found.', { status: 404 });
  const download = url.searchParams.get('download') === '1';
  return new Response(Buffer.from(file.bytes), {
    headers: {
      'Content-Type': file.contentType,
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${file.fileName}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
