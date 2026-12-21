'use client';

import { addToOnboard } from '@/lib/hire/onboard-actions';

export function AddToOnboardButton({ vacancyCandidateId }: { vacancyCandidateId: string }) {
  return (
    <form action={addToOnboard.bind(null, vacancyCandidateId)}>
      <button type="submit" className="btn orange">Add to Onboard</button>
    </form>
  );
}
