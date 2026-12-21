'use server';

import { revalidatePath } from 'next/cache';
import { MEDICAL_PROVIDERS } from './medical-providers';
import { readPortalState, writePortalState } from './portal-state';
import { requireMember } from './session';

export async function setMedicalProvider(form: FormData) {
  const me = await requireMember();
  if (me.role === 'viewer') throw new Error('Not allowed');
  const id = String(form.get('providerId') ?? '');
  const connected = String(form.get('connected') ?? '') === '1';
  if (!MEDICAL_PROVIDERS.some((provider) => provider.id === id)) throw new Error('That medical provider was not found.');
  const state = await readPortalState();
  state.medicalProviders[id] = connected;
  await writePortalState(state);
  revalidatePath('/portal/setup');
  revalidatePath('/portal/onboard', 'layout');
}
