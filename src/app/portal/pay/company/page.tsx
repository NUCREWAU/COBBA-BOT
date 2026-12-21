import { redirect } from 'next/navigation';

export const metadata = { title: 'Customer set-up' };

export default function PayCompanyPage() {
  redirect('/portal/setup');
}
