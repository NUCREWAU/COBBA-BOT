import { NextResponse } from 'next/server';
import { getMemberOrNull } from '@/lib/hire/session';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { applyBookingToWorker, candidateName, notifyMedicalBooking, personForCustomer, providerById } from '@/lib/hire/medical-booking';
import { readPortalState, type MedicalBooking } from '@/lib/hire/portal-state';
import { readStoredBooking } from '@/lib/hire/medical-booking-store';
import { zonedToUtc } from '@/lib/hire/format';

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function memberOrDemo() {
  const member = await getMemberOrNull();
  if (member) return member;
  return null;
}

export async function POST(request: Request) {
  const member = await memberOrDemo();
  if (!member) return bad('Sign in to request a medical booking.', 401);
  if (member.role === 'viewer') return bad('You need manager access to book a medical.', 403);
  const body = await request.json().catch(() => null) as {
    personId?: string;
    providerId?: string;
    preferredDate?: string;
    locationNotes?: string;
    testType?: string;
  } | null;
  const personId = body?.personId?.trim() ?? '';
  const provider = providerById(body?.providerId?.trim() ?? '');
  if (!personId || !provider) return bad('Choose a candidate before requesting a medical booking.');
  const person = await personForCustomer(member.customerId, personId);
  if (!person) return bad('That candidate was not found.', 404);
  const preferredDate = body?.preferredDate?.trim() || null;
  if (preferredDate && !/^\d{2}\/\d{2}\/\d{4}$/.test(preferredDate)) return bad('Use DD/MM/YYYY for the preferred date.');
  const booking: MedicalBooking = {
    status: 'requested',
    providerId: provider.id,
    providerName: 'Clinic',
    preferredDate,
    locationNotes: body?.locationNotes?.trim().slice(0, 200) || null,
    testType: body?.testType?.trim().slice(0, 120) || null,
    appointmentAt: null,
    clinicLocation: null,
    bookingReference: null,
    requestedAt: new Date().toISOString(),
    confirmedAt: null,
  };
  await applyBookingToWorker(personId, booking);
  await notifyMedicalBooking({
    customerName: member.customerName,
    candidate: candidateName(person.candidate),
    provider: provider.name,
    site: person.site,
    role: person.role,
    preferredDate: booking.preferredDate,
    locationNotes: booking.locationNotes,
    testType: booking.testType,
  });
  return NextResponse.json({ ok: true, booking });
}

export async function PATCH(request: Request) {
  const member = await getMemberOrNull();
  const demo = hireDemoEnabled();
  if (!demo && (!member || member.role === 'viewer')) return bad('Not allowed to update a medical booking.', 401);
  const body = await request.json().catch(() => null) as {
    personId?: string;
    providerId?: string;
    appointmentDate?: string;
    appointmentTime?: string;
    appointmentAt?: string;
    clinicLocation?: string;
    bookingReference?: string;
  } | null;
  const personId = body?.personId?.trim() ?? '';
  if (!personId) return bad('Add the candidate.');
  if (member) {
    const person = await personForCustomer(member.customerId, personId);
    if (!person) return bad('That candidate was not found.', 404);
  }
  const state = await readPortalState();
  const current = (await readStoredBooking(personId)) ?? state.workers[personId]?.medicalBooking ?? null;
  const provider = providerById(body?.providerId?.trim() || current?.providerId || '');
  if (!provider) return bad('Choose the provider that confirmed the booking.');
  let appointmentAt = body?.appointmentAt?.trim() || null;
  if (!appointmentAt && body?.appointmentDate && body?.appointmentTime) {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(body.appointmentDate) || !/^\d{2}:\d{2}$/.test(body.appointmentTime)) {
      return bad('Use DD/MM/YYYY and HH:MM AWST for the appointment.');
    }
    const [day, month, year] = body.appointmentDate.split('/');
    appointmentAt = zonedToUtc(`${year}-${month}-${day}`, body.appointmentTime, 'Australia/Perth').toISOString();
  }
  if (!appointmentAt || !body?.clinicLocation?.trim() || !body?.bookingReference?.trim()) {
    return bad('Add the appointment time, clinic location and booking reference.');
  }
  const booking: MedicalBooking = {
    status: 'confirmed',
    providerId: provider.id,
    providerName: 'Clinic',
    preferredDate: current?.preferredDate ?? null,
    locationNotes: current?.locationNotes ?? null,
    testType: current?.testType ?? null,
    appointmentAt,
    clinicLocation: body.clinicLocation.trim().slice(0, 200),
    bookingReference: body.bookingReference.trim().slice(0, 80),
    requestedAt: current?.requestedAt ?? new Date().toISOString(),
    confirmedAt: new Date().toISOString(),
  };
  await applyBookingToWorker(personId, booking);
  return NextResponse.json({ ok: true, booking });
}
