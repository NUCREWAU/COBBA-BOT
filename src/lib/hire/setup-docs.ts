import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createAdminClient } from '@/lib/supabase/admin';
import { hireDemoEnabled } from './demo-flag';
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

const DEMO_RECORD: SetupRecord = {
  creditPdfName: 'credit-application.pdf',
  creditPdfStored: false,
  credit: {
    legalName: 'Client A',
    abnAcn: '12 345 678 901',
    tradingName: 'Client A',
    businessAddress: 'Level 4, 100 St Georges Terrace, Perth WA 6000',
    accountsName: 'Client A Accounts',
    accountsEmail: 'accounts@client-a.example',
    accountsPhone: '08 9321 5500',
    signatoryName: 'Sam Lee',
    signatoryTitle: 'Director',
    tradeReferences: '',
    creditLimit: '$25,000',
    signature: { kind: 'typed', text: 'Sam Lee', png: '', signedAt: '2026-12-14T02:00:00+08:00', signedOn: '14/12/2026', signedTime: '10:00' },
  },
  terms: {
    signatoryName: 'Sam Lee',
    position: 'Director',
    signature: { kind: 'typed', text: 'Sam Lee', png: '', signedAt: '2026-12-14T02:00:00+08:00', signedOn: '14/12/2026', signedTime: '10:00' },
  },
  supervisors: null,
};

export async function readSetupRecord(customerId: string): Promise<SetupRecord> {
  if (hireDemoEnabled()) {
    const saved = await readDisk(customerId);
    if (!saved.credit && !saved.terms) return DEMO_RECORD;
    return {
      ...DEMO_RECORD,
      ...saved,
      credit: saved.credit ? { ...saved.credit, accountsPhone: '08 9321 5500' } : DEMO_RECORD.credit,
      terms: saved.terms
        ? {
            ...saved.terms,
            signature: {
              ...saved.terms.signature,
              signedAt: '2026-12-14T02:00:00+08:00',
              signedOn: '14/12/2026',
              signedTime: '10:00',
            },
          }
        : DEMO_RECORD.terms,
    };
  }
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
