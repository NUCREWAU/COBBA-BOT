import type { CSSProperties } from 'react';
import { candidateFormItems } from '@/lib/hire/onboard-catalog';
import { readCustomerBrand } from '@/lib/hire/customer-brand';
import { readRegisterByToken } from '@/lib/hire/registration-store';
import { RegisterForm } from './RegisterForm';

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const record = await readRegisterByToken(token);
  const brand = record ? await readCustomerBrand(record.customerId) : null;
  const title = brand?.name ? `${brand.name} registration` : 'Registration form';
  return { title, applicationName: brand?.name || 'Registration' };
}

export default async function RegisterPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const record = await readRegisterByToken(token);
  if (!record) {
    return (
      <main className="candidate-register">
        <h1>This link is not active.</h1>
        <p>Open the link from your SMS or email.</p>
      </main>
    );
  }
  const brand = await readCustomerBrand(record.customerId);
  const items = candidateFormItems(record.template).map((item) => ({
    id: item.id,
    title: item.title,
    wetInk: item.form?.mode === 'wet-ink',
    formName: item.form?.fileName ?? null,
  }));
  const accent = brand.colour || '#111111';
  return (
    <main className="candidate-register" style={{ '--client-brand': accent } as CSSProperties}>
      <header className="candidate-brand">
        {brand.logoUrl ? <img src={brand.logoUrl} alt={brand.name} /> : <strong>{brand.name}</strong>}
      </header>
      <h1>Registration form</h1>
      <p>Upload each required document. Dates use DD/MM/YYYY. If a document is missing or out of date, you will receive an SMS and email with a link to upload it.</p>
      <RegisterForm token={token} items={items} />
    </main>
  );
}
