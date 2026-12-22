import { notFound } from 'next/navigation';
import { requireMember } from '@/lib/hire/session';
import { getCustomer, getSites, getVacancy } from '@/lib/hire/data';
import { PageHeader } from '@/components/hire/PageHeader';
import { LodgeForm } from '../../lodge/LodgeForm';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { classificationsReady, loadHireClassifications } from '@/lib/hire/classifications';

export const instant = false;
export const metadata = { title: 'Edit vacancy' };

export default async function EditVacancy({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const me = await requireMember();
  const { v } = await searchParams;
  if (!v) notFound();
  const [vacancy, sites, customer, classifications] = await Promise.all([
    getVacancy(me.customerId, v),
    getSites(me.customerId),
    getCustomer(me.customerId),
    loadHireClassifications().catch(() => null),
  ]);
  if (!vacancy) notFound();
  return (
    <>
      <PageHeader product="hire" title="Edit vacancy" sub="Update the workplace, pay and ad details for this vacancy." />
      {classifications && classificationsReady(classifications)
        ? <LodgeForm sites={sites} billing={customer?.billing_on_file ?? null} demo={hireDemoEnabled()} vacancy={vacancy} classifications={classifications} />
        : <div className="banner err" role="alert">The classification lists could not be loaded.</div>}
    </>
  );
}
