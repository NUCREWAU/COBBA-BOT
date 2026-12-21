'use client';

import { usePathname } from 'next/navigation';
import { productFor } from '@/lib/hire/nav';
import type { CSSProperties, ReactNode } from 'react';

/** Sets the accent colour for the product you are in: Hire blue, Onboard orange, Pay green. */
export function Main({ children }: { children: ReactNode }) {
  const p = productFor(usePathname());
  return <main className="main" style={{ '--accent': p?.colour ?? '#F26B1D' } as CSSProperties}>{children}</main>;
}
