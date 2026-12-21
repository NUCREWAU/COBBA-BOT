import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createAdminClient } from '@/lib/supabase/admin';
import type { SetupRecord } from './setup-docs-types';

export type { CreditApplication, SetupRecord, SignatureRecord, TermsSignature } from './setup-docs-types';

const EMPTY: SetupRecord = { creditPdfName: null, creditPdfStored: false, credit: null, terms: null, supervisors: null };

function diskRecord(customerId: string) {
  return `/tmp/cobba-customer-setup/${customerId}.json`;
}

function diskPdf(customerId: string) {
  return `/tmp/cobba-customer-setup/${customerId}.pdf`;
}

function storageRecord(customerId: string) {
  return `customer-setup/${customerId}/record.json`;
}

function storagePdf(customerId: string) {
  return `customer-setup/${customerId}/credit-application.pdf`;
}

async function readDisk(customerId: string): Promise<SetupRecord> {
  try {
    return { ...EMPTY, ...(JSON.parse(await readFile(diskRecord(customerId), 'utf8')) as SetupRecord) };
  } catch {
    return EMPTY;
  }
}

async function writeDisk(customerId: string, record: SetupRecord) {
  await mkdir('/tmp/cobba-customer-setup', { recursive: true });
  await writeFile(diskRecord(customerId), JSON.stringify(record));
}

export async function readSetupRecord(customerId: string): Promise<SetupRecord> {
  const admin = createAdminClient();
  if (admin) {
    const stored = await admin.storage.from('documents').download(storageRecord(customerId));
    if (!stored.error && stored.data) {
      try {
        return { ...EMPTY, ...(JSON.parse(await stored.data.text()) as SetupRecord) };
      } catch {
        return readDisk(customerId);
      }
    }
  }
  return readDisk(customerId);
}

export async function writeSetupRecord(customerId: string, record: SetupRecord) {
  await writeDisk(customerId, record);
  const admin = createAdminClient();
  if (!admin) return;
  const body = Buffer.from(JSON.stringify(record));
  await admin.storage.from('documents').upload(storageRecord(customerId), body, { contentType: 'application/json', upsert: true });
}

export async function writeCreditPdf(customerId: string, bytes: Buffer) {
  await mkdir('/tmp/cobba-customer-setup', { recursive: true });
  await writeFile(diskPdf(customerId), bytes);
  const admin = createAdminClient();
  if (!admin) return;
  await admin.storage.from('documents').upload(storagePdf(customerId), bytes, { contentType: 'application/pdf', upsert: true });
}

export async function readCreditPdf(customerId: string) {
  const admin = createAdminClient();
  if (admin) {
    const stored = await admin.storage.from('documents').download(storagePdf(customerId));
    if (!stored.error && stored.data) return Buffer.from(await stored.data.arrayBuffer());
  }
  try {
    return await readFile(diskPdf(customerId));
  } catch {
    return null;
  }
}

export function perthStamp(now = new Date()) {
  const signedOn = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Perth', day: '2-digit', month: '2-digit', year: 'numeric' }).format(now);
  const signedTime = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Perth', hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
  return { signedAt: now.toISOString(), signedOn, signedTime };
}
