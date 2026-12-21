'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment } from 'react';
import { FLOWS, productFor } from '@/lib/hire/nav';

/** Lodge → Team checks ad → Cobba searches → Shortlist → Interview → Hired → Then Cobba Onboard */
export function FlowTracker() {
  const path = usePathname();
  const p = productFor(path);
  if (!p) return null;
  const flow = FLOWS[p.key];
  const at = path === '/portal/hire' ? 4
    : path === '/portal/onboard' || path === '/portal/onboard/add' || path === '/portal/onboard/new' ? 0
    : flow.steps.findIndex((s) => s.href === path);
  return (
    <div className="flow" aria-label={`Cobba ${p.name} steps`}>
      {flow.steps.map((s, i) => {
        const cls = i === at ? 'step here' : at > -1 && i < at ? 'step done' : 'step';
        const inner = <><span className="n">{at > -1 && i < at ? '✓' : i + 1}</span>{s.label}</>;
        return (
          <Fragment key={s.label}>
            {s.href ? <Link href={s.href} className={cls} aria-current={i === at ? 'step' : undefined}>{inner}</Link> : <span className={cls}>{inner}</span>}
            <span className={at > -1 && i <= at ? 'step-line on' : 'step-line'} />
          </Fragment>
        );
      })}
      {flow.next && <Link href={flow.next.href} className="step-next" style={{ color: flow.next.colour, borderColor: flow.next.colour }}>Then {flow.next.label} →</Link>}
    </div>
  );
}
