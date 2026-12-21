import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import type { OnboardTemplate } from './onboard-catalog';
import type { RegistrationDoc, RegistrationIssue } from './registration-check';

export type RegisterRecord = {
  token: string;
  customerId: string;
  personId: string;
  firstName: string;
  mobile: string | null;
  email: string | null;
  template: OnboardTemplate;
  docs: RegistrationDoc[];
  issues: RegistrationIssue[];
  lastChaseAt: string | null;
  lastChaseText: string | null;
};

const STORE = '/tmp/cobba-onboard-register.json';

async function readStore(): Promise<Record<string, RegisterRecord>> {
  try {
    return JSON.parse(await readFile(STORE, 'utf8')) as Record<string, RegisterRecord>;
  } catch {
    return {};
  }
}

async function writeStore(store: Record<string, RegisterRecord>) {
  await mkdir('/tmp', { recursive: true });
  await writeFile(STORE, JSON.stringify(store));
}

export async function writeRegisterRecord(record: RegisterRecord) {
  const store = await readStore();
  store[record.token] = record;
  store[`person:${record.personId}`] = record;
  await writeStore(store);
}

export async function readRegisterByToken(token: string) {
  const store = await readStore();
  return store[token] ?? null;
}

export async function readRegisterByPerson(personId: string) {
  const store = await readStore();
  return store[`person:${personId}`] ?? null;
}

export async function ensureRegisterRecord(input: Omit<RegisterRecord, 'token' | 'docs' | 'issues' | 'lastChaseAt' | 'lastChaseText'> & { token?: string }) {
  const existing = await readRegisterByPerson(input.personId);
  if (existing) return existing;
  const record: RegisterRecord = {
    token: input.token || crypto.randomUUID().replace(/-/g, ''),
    customerId: input.customerId,
    personId: input.personId,
    firstName: input.firstName,
    mobile: input.mobile,
    email: input.email,
    template: input.template,
    docs: [],
    issues: [],
    lastChaseAt: null,
    lastChaseText: null,
  };
  await writeRegisterRecord(record);
  return record;
}
