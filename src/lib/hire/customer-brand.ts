import 'server-only';

import { hireDemoEnabled } from './demo-flag';

export type CustomerBrand = { name: string; logoUrl: string; colour: string };

export async function readCustomerBrand(customerId: string): Promise<CustomerBrand> {
  if (hireDemoEnabled()) {
    const { getCustomer } = await import('./data');
    const customer = await getCustomer(customerId);
    return {
      name: customer?.name || 'Registration',
      logoUrl: customer?.brand_logo_url || '',
      colour: /^#[0-9a-fA-F]{6}$/.test(customer?.brand_colour ?? '') ? customer!.brand_colour! : '',
    };
  }
  const { createAdmin } = await import('./admin');
  const { data } = await createAdmin().from('customers').select('name, brand_logo_url, brand_colour').eq('id', customerId).maybeSingle();
  const colour = typeof data?.brand_colour === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.brand_colour) ? data.brand_colour : '';
  return {
    name: data?.name || 'Registration',
    logoUrl: data?.brand_logo_url || '',
    colour,
  };
}
