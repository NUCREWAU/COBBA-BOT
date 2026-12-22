import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { loadOnboard } from '@/lib/hire/portal-state';
import { getCustomer } from '@/lib/hire/data';
import { readSetupRecord } from '@/lib/hire/setup-docs';
import { resolvedSupervisors } from '@/lib/hire/supervisors';
import { isAccountApproved } from '@/lib/hire/setup';
import { PayQuoteForm } from '@/components/hire/PayQuoteForm';
import { readRateCard } from '@/lib/pay/rate-store';

export const metadata = { title: 'Enter offer' };

export default async function EnterOfferPage() {
  const me = await requireMember();
  const [loaded, customer, setup, card] = await Promise.all([
    loadOnboard(me.customerId),
    getCustomer(me.customerId),
    readSetupRecord(me.customerId),
    readRateCard('2026-27'),
  ]);
  const demo = hireDemoEnabled();
  const workers = loaded.mobilising.filter((person) => person.ready).map((person) => ({
    id: person.id,
    name: `${person.candidate.first_name} ${person.candidate.last_initial}.`,
    role: person.role,
    site: person.site,
    rate: person.role === 'Site Supervisor' ? '85' : person.role === 'Boilermaker' ? '72' : '65',
  }));
  return (
    <>
      <PageHeader product="pay" title="Enter offer" sub="Pick a worker who is Ready to start, then send the charge rate per hour + GST to the COBBA team." />
      <PayQuoteForm
        canEdit={me.role !== 'viewer'}
        accountApproved={demo || Boolean(customer && isAccountApproved(customer))}
        defaults={resolvedSupervisors(setup.supervisors, demo)}
        siteSupervisors={loaded.templates.map((template) => ({
          site: template.site ?? '',
          supervisor1: template.supervisor1 ?? null,
          supervisor2: template.supervisor2 ?? null,
        }))}
        accounts={{
          name: setup.credit?.accountsName || customer?.name || '',
          email: setup.credit?.accountsEmail || customer?.billing_email || '',
          phone: setup.credit?.accountsPhone || '08 9321 5500',
        }}
        workers={workers}
        card={card}
      />
    </>
  );
}
