'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/browser';
import { fmtTime } from '@/lib/hire/format';

type Item = { id: number; at: string; text: string };

/** What Cobba is doing, live. New activity rows appear without a refresh (Supabase Realtime). */
export function LiveFeed({ customerId, vacancyId, initial, tz, live = true }: { customerId: string; vacancyId: string; initial: Item[]; tz: string; live?: boolean }) {
  const [items, setItems] = useState<Item[]>(initial);
  useEffect(() => {
    setItems(initial);
    if (!live) return;
    const sb = createClient();
    const ch = sb.channel(`activity-${vacancyId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity', filter: `vacancy_id=eq.${vacancyId}` }, (p) => {
        const r = p.new as Item & { customer_id: string; visible_to_client: boolean };
        if (r.customer_id === customerId && r.visible_to_client) setItems((xs) => [r, ...xs].slice(0, 12));
      })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [customerId, vacancyId, initial, live]);
  return (
    <section className="card pad">
      <div className="lab" style={{ color: 'var(--hire)' }}>What Cobba is doing</div>
      <div className="feed" style={{ marginTop: 8 }} aria-live="polite">
        {items.map((i) => <div key={i.id}><time>{fmtTime(i.at, tz)}</time><span style={{ color: 'var(--soft)' }}>{i.text}</span></div>)}
        {items.length === 0 && <div style={{ color: 'var(--muted)' }}>Nothing yet. This updates live.</div>}
      </div>
    </section>
  );
}
