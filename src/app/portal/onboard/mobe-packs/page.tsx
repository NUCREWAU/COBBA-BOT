import { OnboardList } from '../OnboardList';

export const metadata = { title: 'Mobe packs' };

export default function MobePacks() {
  return <OnboardList title="Mobe packs" sub="Sent when all 27 items are done. Travel, site contacts, PPE and first-day details." step={3} />;
}
