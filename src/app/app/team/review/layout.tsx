import { connection } from 'next/server';
import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { TeamSidebar } from '@/components/hire/TeamSidebar';
import { AskCobbaButton, AskCobbaProvider } from '@/components/hire/SectionAssistant';
import { PortalChrome } from '@/components/hire/PortalChrome';
import '@/app/portal/hire-portal.css';

export const instant = false;

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const actor = await requireNucrewTeam();
  const firstName = actor.name.trim().split(/\s+/)[0] || 'there';
  return (
    <AskCobbaProvider firstName={firstName} plan="NUCREW">
    <div className="hire-app">
      <PortalChrome title="NUCREW team" sidebar={<TeamSidebar name={actor.name} />}>
        <main className="main">
          <div className="team-top">
            <p className="team-banner">NUCREW team · not visible to customers</p>
            <AskCobbaButton />
          </div>
          {children}
        </main>
      </PortalChrome>
    </div>
    </AskCobbaProvider>
  );
}
