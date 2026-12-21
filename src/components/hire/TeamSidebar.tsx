'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BotMark } from './BotMark';

const ITEMS = [
  { href: '/app/team/review', label: 'Review queue' },
  { href: '/app/team/searches', label: 'Live searches' },
  { href: '/app/team/approvals', label: 'Customer approvals' },
  { href: '/app/team/payroll', label: 'Payroll queue' },
  { href: '/app/team/rates', label: 'Pay rates by state' },
  { href: '/app/team/esign', label: 'E-sign templates' },
  { href: '/app/team/admins', label: 'Team admins' },
];

export function TeamSidebar({ name }: { name: string }) {
  const path = usePathname();
  return (
      <nav className="side team-side" aria-label="NUCREW team">
        <div className="brand"><BotMark /><b>NUCREW</b></div>
        <p className="team-note">NUCREW team · not visible to customers</p>
        {ITEMS.map((item) => (
          <Link key={item.href} href={item.href} className="nb" aria-current={path === item.href ? 'page' : undefined}>
            {item.label}
          </Link>
        ))}
        <div className="side-foot">
          <div className="me"><div><b>{name}</b><small>NUCREW team</small></div></div>
        </div>
      </nav>
  );
}
