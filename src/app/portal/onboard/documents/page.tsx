import { OnboardList } from '../OnboardList';

export const metadata = { title: 'Documents and checks' };

export default function Documents() {
  return <OnboardList title="Documents and checks" sub="Police checks, right to work, licences, tickets and references." step={1} />;
}
