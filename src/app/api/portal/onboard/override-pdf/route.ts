import { requireMember } from '@/lib/hire/session';
import { getOnboardPeople } from '@/lib/hire/data';
import { readPortalState, writePortalState } from '@/lib/hire/portal-state';
import { templateItems } from '@/lib/hire/onboard-catalog';
import { writeOverridePdf } from '@/lib/hire/override-store';
import { buildMobeZip } from '@/lib/hire/mobe-zip';

export async function POST(request: Request) {
  const me = await requireMember();
  if (me.role !== 'admin' && me.role !== 'manager') return Response.json({ error: 'Only admin or internal staff can override a PDF.' }, { status: 403 });
  const form = await request.formData();
  const personId = String(form.get('personId') ?? '');
  const itemId = String(form.get('itemId') ?? '');
  const file = form.get('file');
  if (!(file instanceof File) || file.size < 1) return Response.json({ error: 'Choose a PDF.' }, { status: 400 });
  if (file.size > 8_000_000) return Response.json({ error: 'The PDF must be under 8 MB.' }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 4).toString() !== '%PDF') return Response.json({ error: 'Upload a PDF.' }, { status: 400 });
  const people = await getOnboardPeople(me.customerId);
  const person = people.find((row) => row.id === personId);
  const state = await readPortalState();
  const record = state.workers[personId];
  const template = state.templates.find((row) => row.id === record?.templateId);
  if (!person || !record?.deployed || !template || !templateItems(template).some((item) => item.id === itemId)) {
    return Response.json({ error: 'That checklist item was not found.' }, { status: 404 });
  }
  await writeOverridePdf(me.customerId, personId, itemId, bytes);
  record.answers[itemId] = 'yes';
  record.notes[itemId] = `Override PDF · ${file.name}`;
  const ready = templateItems(template).every((item) => record.answers[item.id] === 'yes' || record.answers[item.id] === 'na');
  if (ready) {
    await buildMobeZip({ customerId: me.customerId, personId, candidate: person.candidate, template });
    record.mobeSentAt = record.mobeSentAt || new Date().toISOString();
  }
  state.workers[personId] = record;
  await writePortalState(state);
  return Response.json({ ok: true, ready });
}
