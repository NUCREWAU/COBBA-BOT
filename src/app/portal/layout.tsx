import { connection } from 'next/server';
import { requireMember } from '@/lib/hire/session';
import { getCustomer } from '@/lib/hire/data';
import { Sidebar } from '@/components/hire/Sidebar';
import { Main } from '@/components/hire/Main';
import { Footer } from '@/components/hire/Footer';
import './hire-portal.css';

export const instant = false;

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const me = await requireMember();
  const c = await getCustomer(me.customerId);
  const steps = c ? [!!c.abn, true, !!c.billing_on_file, !!c.terms_signed_on, !!c.brand_logo_url, c.setup_credit_application_done] : [];
  return (
    <div className="hire-app">
      <div className="shell">
        <Sidebar customerName={me.customerName} userName={me.fullName} role={me.role} setupDone={steps.filter(Boolean).length} setupTotal={6} />
        <Main>
          {children}
          <Footer />
        </Main>
      </div>
    </div>
  );
}
