import 'server-only';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import type { MedicalBooking } from './portal-state';

const STORE = '/tmp/cobba-medical-bookings.json';

type Store = Record<string, MedicalBooking>;

async function readStore(): Promise<Store> {
  try {
    return JSON.parse(await readFile(STORE, 'utf8')) as Store;
  } catch {
    return {};
  }
}

export async function readStoredBooking(personId: string) {
  const store = await readStore();
  return store[personId] ?? null;
}

export async function readStoredBookings() {
  return readStore();
}

export async function writeStoredBooking(personId: string, booking: MedicalBooking) {
  const store = await readStore();
  store[personId] = booking;
  await mkdir('/tmp', { recursive: true });
  await writeFile(STORE, JSON.stringify(store));
}
