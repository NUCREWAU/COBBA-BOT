import 'server-only';
import { candidateName, fmtDate, fmtTime } from './format';
import { sendEmail } from './integrations/graph';
import { MEDICAL_PROVIDERS } from './medical-providers';
import { readStoredBooking, writeStoredBooking } from './medical-booking-store';
import { getOnboardPeople } from './data';
import { readPortalState, writePortalState, type MedicalBooking } from './portal-state';
import { hireDemoEnabled } from './demo-flag';

export function bookingNote(booking: MedicalBooking) {
  if (booking.status === 'confirmed') return `Confirmed · ${booking.providerName}`;
  return `Booking requested · ${booking.providerName}`;
}

export function appointmentLabel(iso: string, tz = 'Australia/Perth') {
  return `${fmtDate(iso, tz)} ${fmtTime(iso, tz)} AWST`;
}

export function applyBookingRecord<T extends { templateId: string | null; answers: Record<string, 'yes' | 'no' | 'na'>; notes: Record<string, string>; medicalBooking: MedicalBooking | null }>(
  worker: T,
  booking: MedicalBooking,
  templates: { id: string; sections: { items: { id: string; title: string }[] }[] }[],
) {
  const template = templates.find((row) => row.id === worker.templateId) ?? templates[0];
  const item = template?.sections.flatMap((section) => section.items).find((row) => row.title === 'Medical Booking');
  const itemId = item?.id ?? 's2i1';
  worker.medicalBooking = booking;
  worker.notes[itemId] = bookingNote(booking);
  worker.answers[itemId] = booking.status === 'confirmed' ? 'yes' : 'no';
  return worker;
}

export async function applyBookingToWorker(personId: string, booking: MedicalBooking) {
  const state = await readPortalState();
  const worker = state.workers[personId];
  if (worker) {
    applyBookingRecord(worker, booking, state.templates);
    await writePortalState(state);
  }
  await writeStoredBooking(personId, booking);
}

export async function bookingFor(personId: string, fallback: MedicalBooking | null) {
  return (await readStoredBooking(personId)) ?? fallback;
}

export async function notifyMedicalBooking(input: {
  customerName: string;
  candidate: string;
  provider: string;
  site: string;
  role: string;
  preferredDate: string | null;
  locationNotes: string | null;
  testType: string | null;
}) {
  const html = `
    <p>A medical booking was requested.</p>
    <p>
      <b>Candidate:</b> ${input.candidate}<br>
      <b>Customer:</b> ${input.customerName}<br>
      <b>Provider:</b> ${input.provider}<br>
      <b>Site:</b> ${input.site}<br>
      <b>Role:</b> ${input.role}<br>
      <b>Preferred date:</b> ${input.preferredDate || 'Not given'}<br>
      <b>Location notes:</b> ${input.locationNotes || 'Not given'}<br>
      <b>Test type:</b> ${input.testType || 'Not given'}
    </p>
    <p>COBBA BOT can book this in the chosen provider portal. Portal sign-in stays with the provider.</p>
  `;
  try {
    await sendEmail({ name: 'COBBA BOT', email: 'hello@cobbabot.com.au' }, `Medical booking · ${input.candidate} · ${input.provider}`, html);
  } catch (error) {
    if (!hireDemoEnabled()) throw error;
  }
  const webhookUrl = process.env.COBBA_BOT_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'onboard.medical_booking',
        candidate: input.candidate,
        customer: input.customerName,
        provider: input.provider,
        site: input.site,
        role: input.role,
        preferredDate: input.preferredDate,
        locationNotes: input.locationNotes,
        testType: input.testType,
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    console.error('[medical-booking] webhook failed', error);
  }
}

export function providerById(id: string) {
  return MEDICAL_PROVIDERS.find((provider) => provider.id === id) ?? null;
}

export async function personForCustomer(customerId: string, personId: string) {
  const people = await getOnboardPeople(customerId);
  return people.find((person) => person.id === personId) ?? null;
}

export { candidateName };
