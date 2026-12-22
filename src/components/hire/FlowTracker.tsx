'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment } from 'react';
import { FLOWS, isOverviewPath, productFor } from '@/lib/hire/nav';
import { useStaffAccess } from './StaffAccess';

function stepIndex(path: string, product: 'hire' | 'onboard' | 'pay') {
  if (isOverviewPath(path)) return -1;
  if (product === 'hire') {
    if (path.startsWith('/portal/hire/lodge')) return 0;
    if (path.startsWith('/portal/hire/vacancies')) return 1;
    if (path.startsWith('/portal/hire/shortlist')) return 3;
    if (path.startsWith('/portal/hire/interviews')) return 4;
    if (path.startsWith('/portal/hire/hired')) return 5;
    return -1;
  }
  if (product === 'onboard') {
    if (path.startsWith('/portal/onboard/add') || path.startsWith('/portal/onboard/templates')) return 0;
    if (path.startsWith('/portal/onboard/mobilising')) return 1;
    return -1;
  }
  if (path.startsWith('/portal/pay/offer')) return 1;
  if (path.startsWith('/portal/pay/offers')) return 2;
  if (path.startsWith('/portal/pay/workers')) return 3;
  return -1;
}

export function FlowTracker() {
  const path = usePathname();
  const p = productFor(path);
  if (!p) return null;
  const staff = useStaffAccess();
  const flow = FLOWS[p.key];
  const steps = p.key === 'pay' && !staff ? flow.steps.filter((step) => step.href !== '/portal/pay/workers' && step.href !== '/portal/pay/offers') : flow.steps;
  const at = stepIndex(path, p.key);
  const visibleAt = steps.findIndex((step) => step.label === flow.steps[at]?.label);
  const compact = visibleAt > -1 ? `Step ${visibleAt + 1} of ${steps.length}` : 'Overview';
  return (
    <>
      <div className="flow-compact" aria-label={`Cobba ${p.name} steps`}>{compact}{at > -1 ? ` · ${flow.steps[at]?.label}` : ''}</div>
      <div className="flow" aria-label={`Cobba ${p.name} steps`}>
        {steps.map((s, i) => {
          const cls = i === visibleAt ? 'step here' : visibleAt > -1 && i < visibleAt ? 'step done' : 'step';
          const inner = <><span className="n">{visibleAt > -1 && i < visibleAt ? '✓' : i + 1}</span>{s.label}</>;
          return (
            <Fragment key={s.label}>
              {s.href ? <Link href={s.href} className={cls} aria-current={i === visibleAt ? 'step' : undefined}>{inner}</Link> : <span className={cls}>{inner}</span>}
              <span className={visibleAt > -1 && i < visibleAt ? 'step-line on' : 'step-line'} />
            </Fragment>
          );
        })}
        {flow.next && <Link href={flow.next.href} className="step-next" style={{ color: flow.next.colour, borderColor: flow.next.colour }}>Then {flow.next.label} →</Link>}
      </div>
    </>
  );
}
