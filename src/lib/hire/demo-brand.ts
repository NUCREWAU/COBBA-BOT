import 'server-only';

import { mkdir, readFile, writeFile } from 'node:fs/promises';

type DemoBrand = { brand_logo_url?: string; brand_colour?: string };

function pathFor(customerId: string) {
  return `/tmp/cobba-demo-brand/${customerId.replace(/[^a-zA-Z0-9_-]/g, '')}.json`;
}

export async function readDemoBrand(customerId: string): Promise<DemoBrand> {
  try {
    return JSON.parse(await readFile(pathFor(customerId), 'utf8')) as DemoBrand;
  } catch {
    return {};
  }
}

export async function writeDemoBrand(customerId: string, brand: DemoBrand) {
  await mkdir('/tmp/cobba-demo-brand', { recursive: true });
  await writeFile(pathFor(customerId), JSON.stringify(brand));
}
