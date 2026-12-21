import { OnboardList } from '../OnboardList';

export const metadata = { title: 'Medicals' };

export default function Medicals() {
  return <OnboardList title="Medicals" sub="Booked by Cobba. Results are filed when they arrive." step={2} />;
}
