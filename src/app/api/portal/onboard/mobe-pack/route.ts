import { requireMember } from '@/lib/hire/session';
import { getOnboardPeople } from '@/lib/hire/data';
import { loadOnboard } from '@/lib/hire/portal-state';
import { buildMobeZip, readMobeZip } from '@/lib/hire/mobe-zip';

export async function GET(request: Request) {
  const me = await requireMember();
  const personId = new URL(request.url).searchParams.get('personId') || '';
  const loaded = await loadOnboard(me.customerId);
  const person = loaded.mobilising.find((row) => row.id === personId);
  const template = loaded.templates.find((row) => row.id === person?.templateId);
  if (!person?.ready || !template) return new Response('Not ready.', { status: 404 });
  const existing = await readMobeZip(me.customerId, personId);
  const bytes = existing ?? await buildMobeZip({ customerId: me.customerId, personId, candidate: person.candidate, template });
  const people = await getOnboardPeople(me.customerId);
  const name = people.find((row) => row.id === personId);
  const filename = `${name?.candidate.last_initial || 'Pack'}, ${name?.candidate.first_name || 'Candidate'} - Mobe Pack.zip`.replace(/[^\w.\-, ]+/g, '');
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
