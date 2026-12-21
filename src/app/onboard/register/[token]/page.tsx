import { candidateFormItems } from '@/lib/hire/onboard-catalog';
import { readRegisterByToken } from '@/lib/hire/registration-store';
import { RegisterForm } from './RegisterForm';

export const metadata = { title: 'Registration form' };

export default async function RegisterPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const record = await readRegisterByToken(token);
  if (!record) {
    return (
      <main className="track">
        <h1>This link is not active.</h1>
        <p>Open the link from your SMS or email.</p>
      </main>
    );
  }
  const items = candidateFormItems(record.template).map((item) => ({
    id: item.id,
    title: item.title,
    wetInk: item.form?.mode === 'wet-ink',
    formName: item.form?.fileName ?? null,
  }));
  return (
    <main className="track">
      <h1>Registration form</h1>
      <p>Upload each required document. Dates use DD/MM/YYYY. If a document is missing or out of date, COBBA BOT will SMS and email you a link to upload it.</p>
      <RegisterForm token={token} items={items} />
    </main>
  );
}
