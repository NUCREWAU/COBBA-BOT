import { connection } from 'next/server';
import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { TeamSidebar } from '@/components/hire/TeamSidebar';
import { SectionAssistant } from '@/components/hire/SectionAssistant';
import { PortalChrome } from '@/components/hire/PortalChrome';
import '@/app/portal/hire-portal.css';

export const instant = false;

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const actor = await requireNucrewTeam();
  return (
    <div className="hire-app">
      <PortalChrome title="NUCREW team" sidebar={<TeamSidebar name={actor.name} />}>
        <main className="main">
          <p className="team-banner">NUCREW team · not visible to customers</p>
          {children}
        </main>
      </PortalChrome>
      <SectionAssistant customerName="NUCREW team" />
    </div>
  );
}
