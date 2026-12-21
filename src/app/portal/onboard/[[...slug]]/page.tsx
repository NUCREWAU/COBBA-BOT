import { notFound } from 'next/navigation';
import { ComingNext } from '@/components/hire/ComingNext';

const PAGES: Record<string, { title: string; sub: string; points: string[] }> = {
  '': { title: 'Onboard overview', sub: 'Cobba chases every form, check and booking. You only step in when it matters.', points: ['Every new starter against the steps', 'What Cobba chased today', 'Only what needs you'] },
  mobilising: { title: 'Mobilising', sub: 'All 27 items, tracked live for every worker.', points: ['Pick a worker to see all 27 items', 'What Cobba is chasing and when', 'Starts at 10 of 27 from Cobba Hire'] },
  documents: { title: 'Documents and checks', sub: 'Police checks, right to work, licences and tickets.', points: ['Verified, in progress and failed', 'Expiry dates tracked', 'Reminders before anything lapses'] },
  medicals: { title: 'Medicals', sub: 'Booked by Cobba, results filed when they arrive.', points: ['Bookings and rescheduling', 'Reminders to the worker', 'Results filed automatically'] },
  'mobe-packs': { title: 'Mobe packs', sub: 'Flights, accommodation, site info and first-day details.', points: ['Sent at 27 of 27', 'Travel, site contacts, PPE', 'Then hand-over to Cobba Pay'] },
};

export default async function Onboard({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const page = PAGES[(slug ?? []).join('/')];
  if (!page) notFound();
  return <ComingNext product="onboard" {...page} />;
}
