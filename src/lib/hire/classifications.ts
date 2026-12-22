import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { HireClassifications } from './classification-types';

async function classificationClient() {
  return createAdminClient() ?? await createClient();
}

/** Load the shared Lodge a vacancy lists from the classification tables. */
export async function loadHireClassifications(): Promise<HireClassifications> {
  const sb = await classificationClient();
  const [industries, titles, rosters, regions] = await Promise.all([
    sb.from('classification_industries').select('id, name, sort').eq('active', true).order('sort').order('name'),
    sb.from('classification_position_titles').select('industry_id, name').eq('active', true).order('name'),
    sb.from('classification_rosters').select('name, sort').order('sort').order('name'),
    sb.from('classification_regions').select('name, state, sort').order('sort').order('name'),
  ]);
  const error = industries.error || titles.error || rosters.error || regions.error;
  if (error) throw new Error(error.message);
  return {
    industries: (industries.data ?? []).map((row) => ({ id: String(row.id), name: String(row.name) })),
    titles: (titles.data ?? []).map((row) => ({ industryId: String(row.industry_id), name: String(row.name) })),
    rosters: (rosters.data ?? []).map((row) => String(row.name)),
    regions: (regions.data ?? []).map((row) => ({ name: String(row.name), state: String(row.state) })),
  };
}

export function classificationsReady(lists: HireClassifications) {
  return lists.industries.length > 0 && lists.rosters.length > 0 && lists.regions.length > 0;
}
