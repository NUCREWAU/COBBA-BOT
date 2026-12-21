'use client';

import { useTransition } from 'react';
import { notThisTime } from '@/lib/hire/actions';

export function NotThisTimeButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className="btn ghost" disabled={pending}
      onClick={() => { if (confirm('Let this candidate know it is not this time?')) start(() => notThisTime(id)); }}>
      {pending ? 'Saving…' : 'Not this time'}
    </button>
  );
}
