import { OnboardList } from '../OnboardList';

export const metadata = { title: 'Mobilising' };

export default async function Mobilising({ searchParams }: { searchParams: Promise<{ carried?: string }> }) {
  const { carried } = await searchParams;
  const notice = carried === 'hire'
    ? 'Cobba Hire details carried over. Name, contact, role, site and start date are already here.'
    : carried === 'new'
      ? 'New hire added. Cobba will chase the checklist by SMS and email.'
      : '';
  return (
    <>
      {notice ? <div className="banner ok" role="status">{notice}</div> : null}
      <OnboardList title="Mobilising" sub="Every new hire Cobba is moving through the 27 items." step={0} />
    </>
  );
}
