import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { getVacancies } from '@/lib/hire/data';
import { DEMO_CUSTOMER_ID } from '@/lib/hire/demo';
import { plainStatus } from '@/lib/hire/plain-status';
import { vacancyWorkplace } from '@/lib/hire/vacancy-pay';

export const metadata = { title: 'Review queue' };

export default async function ReviewQueuePage() {
  await requireNucrewTeam();
  const vacancies = await getVacancies(DEMO_CUSTOMER_ID);
  const queue = vacancies.filter((row) => row.status === 'team_check' || row.status === 'lodged');
  return (
    <>
      <h1>Review queue</h1>
      <p className="setup-copy">Ads waiting for the team to check. Cobba starts searching as soon as the vacancy is lodged.</p>
      <section className="card">
        {queue.length === 0 && <div className="pad">No ads are waiting.</div>}
        {queue.map((row) => (
          <div key={row.id} className="list-row">
            <div className="grow"><b>{row.title}</b><small>{vacancyWorkplace(row)} · {plainStatus(row.status)}</small></div>
            <span className="pill orange">In review</span>
          </div>
        ))}
      </section>
    </>
  );
}
