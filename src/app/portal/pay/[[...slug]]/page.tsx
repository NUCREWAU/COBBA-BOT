import { notFound } from 'next/navigation';
import { ComingNext } from '@/components/hire/ComingNext';

const PAGES: Record<string, { title: string; sub: string; points: string[] }> = {
  '': { title: 'Pay overview', sub: 'Employed and paid through NUCREW. Payroll runs quietly in the background.', points: ['Approval gate: credit check, debtors insurance, credit watch, signed terms', 'Workers on payroll and what needs you', 'Your account status'] },
  offers: { title: 'Offers to enter', sub: 'Start date, site, rate, roster, award. Then the worker turns green.', points: ['Start date and site', 'Rate, roster and point of hire', 'Casual flat rate or penalties, award'] },
  workers: { title: 'Workers on payroll', sub: 'Everyone working for you through Cobba Pay.', points: ['Payroll ready (green)', 'Contract, WHS and policies', 'Bank, tax and super via a link in your brand'] },
  timesheets: { title: 'Timesheets', sub: 'Approve hours. Payroll does the rest.', points: ['Approve from your phone', 'Queries go to the payroll team'] },
  invoices: { title: 'Invoices', sub: 'Weekly invoices on your agreed payment terms.', points: ['Hours, mark-up and fees', 'GST shown separately'] },
};

export default async function Pay({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const page = PAGES[(slug ?? []).join('/')];
  if (!page) notFound();
  return <ComingNext product="pay" {...page} />;
}
