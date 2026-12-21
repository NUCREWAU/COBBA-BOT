import { connection } from 'next/server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/hire/session';
import { getCustomer, getSites } from '@/lib/hire/data';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';
import { isAccountApproved, isPortalUnlocked, isSetupFilled, portalPathIsGated, setupDoneCount } from '@/lib/hire/setup';
import { Sidebar } from '@/components/hire/Sidebar';
import { StaffAccess } from '@/components/hire/StaffAccess';
import { nucrewTeamActor } from '@/lib/hire/team-gate';
import { Main } from '@/components/hire/Main';
import { Footer } from '@/components/hire/Footer';
import { AskCobbaProvider } from '@/components/hire/SectionAssistant';
import { isPlanTier, PLAN_TIERS } from '@/lib/hire/plans';
import { PortalChrome } from '@/components/hire/PortalChrome';
import './hire-portal.css';

export const instant = false;

function previewPending(search: string) {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  return params.get('preview') === 'pending' || params.get('previewLocked') === '1';
}

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const me = await requireMember();
  const [customer, sites] = await Promise.all([getCustomer(me.customerId), getSites(me.customerId)]);
  const headerList = await headers();
  const path = headerList.get('x-request-path') || '/portal/hire';
  const search = headerList.get('x-request-search') || '';
  const demo = hireDemoEnabled();
  const pendingPreview = demo && previewPending(search);
  const locked = pendingPreview || (!demo && (!customer || !isPortalUnlocked(customer, sites)));
  if (locked && portalPathIsGated(path)) {
    redirect(pendingPreview ? '/portal/setup?preview=pending' : '/portal/setup?gate=1');
  }
  const done = customer ? setupDoneCount(customer, sites.length) : 0;
  const filled = customer ? isSetupFilled(customer, sites) : false;
  const approved = customer ? isAccountApproved(customer) : false;
  const badge = pendingPreview || (filled && !approved) ? 'pending' : approved && filled ? 'approved' : 'progress';
  const staff = Boolean(await nucrewTeamActor());
  const firstName = me.fullName.trim().split(/\s+/)[0] || 'there';
  const plan = isPlanTier(customer?.plan_tier) ? `${PLAN_TIERS[customer.plan_tier].label} Plan` : 'Silver Plan';
  return (
    <StaffAccess staff={staff}>
    <AskCobbaProvider firstName={firstName} plan={plan}>
    <div className={path.startsWith('/portal/onboard') ? 'hire-app onboard-surface' : path.startsWith('/portal/pay') ? 'hire-app pay-surface' : 'hire-app'}>
      <PortalChrome
        sidebar={(
          <Sidebar
            customerName={me.customerName}
            userName={me.fullName}
            role={me.role}
            setupDone={done}
            setupTotal={6}
            locked={locked}
            previewPending={pendingPreview}
            demo={demo}
            badge={badge}
          />
        )}
      >
        <Main>
          {children}
          <Footer />
        </Main>
      </PortalChrome>
    </div>
    </AskCobbaProvider>
    </StaffAccess>
  );
}
