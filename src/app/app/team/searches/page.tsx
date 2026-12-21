import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { getVacancies } from '@/lib/hire/data';
import { DEMO_CUSTOMER_ID } from '@/lib/hire/demo';
import { plainStatus } from '@/lib/hire/plain-status';
import { vacancyWorkplace } from '@/lib/hire/vacancy-pay';

export const metadata = { title: 'Live searches' };

export default async function LiveSearchesPage() {
  await requireNucrewTeam();
  const vacancies = await getVacancies(DEMO_CUSTOMER_ID);
  const live = vacancies.filter((row) => ['searching', 'shortlist', 'interview'].includes(row.status));
  return (
    <>
      <h1>Live searches</h1>
      <section className="card">
        {live.length === 0 && <div className="pad">No live searches.</div>}
        {live.map((row) => (
          <div key={row.id} className="list-row">
            <div className="grow"><b>{row.title}</b><small>{vacancyWorkplace(row)} · {plainStatus(row.status)}</small></div>
            <span className="pill blue">Live</span>
          </div>
        ))}
      </section>
    </>
  );
}
