import { connection } from 'next/server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/hire/session';
import { getCustomer, getSites } from '@/lib/hire/data';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { isSetupComplete, portalPathIsGated, setupDoneCount } from '@/lib/hire/setup';
import { Sidebar } from '@/components/hire/Sidebar';
import { Main } from '@/components/hire/Main';
import { Footer } from '@/components/hire/Footer';
import './hire-portal.css';

export const instant = false;

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const me = await requireMember();
  const [customer, sites] = await Promise.all([getCustomer(me.customerId), getSites(me.customerId)]);
  const path = (await headers()).get('x-request-path') || '/portal/hire';
  if (!hireDemoEnabled() && customer && portalPathIsGated(path) && !isSetupComplete(customer, sites)) {
    redirect('/portal/setup?gate=1');
  }
  const done = customer ? setupDoneCount(customer, sites.length) : 0;
  return (
    <div className="hire-app">
      <div className="shell">
        <Sidebar customerName={me.customerName} userName={me.fullName} role={me.role} setupDone={done} setupTotal={6} />
        <Main>
          {children}
          <Footer />
        </Main>
      </div>
    </div>
  );
}
