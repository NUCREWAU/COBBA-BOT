'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PRODUCTS, productFor, type ProductKey } from '@/lib/hire/nav';
import { BotMark } from './BotMark';
import { useStaffAccess } from './StaffAccess';

const LOCK_TIP = 'Complete and approve Customer set-up to unlock';

function LockIcon() {
  return (
    <svg className="lock" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function Sidebar(props: { customerName: string; userName: string; role: string; setupDone: number; setupTotal: number; locked?: boolean; previewPending?: boolean; demo?: boolean; badge?: 'progress' | 'pending' | 'approved' }) {
  const staff = useStaffAccess();
  const path = usePathname();
  const search = useSearchParams();
  const current = productFor(path)?.key;
  const [open, setOpen] = useState<ProductKey | null>(current ?? 'hire');
  useEffect(() => { if (current) setOpen(current); }, [current]);
  const initials = props.userName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const previewPending = !!props.demo && (search.get('preview') === 'pending' || search.get('previewLocked') === '1');
  const locked = previewPending || (!props.demo && !!props.locked);
  const setupHref = previewPending ? '/portal/setup?preview=pending' : '/portal/setup';
  const homeHref = locked ? setupHref : '/portal/hire';
  const badge = props.demo ? (previewPending ? 'pending' : 'approved') : (props.badge ?? (props.setupDone === props.setupTotal ? 'approved' : 'progress'));
  const badgeLabel = badge === 'pending' ? 'Pending approval' : badge === 'approved' ? 'Approved' : `Set-up ${props.setupDone}/${props.setupTotal}`;
  const badgeClass = badge === 'approved' ? 'badge green' : 'badge';

  return (
    <nav className="side" aria-label="Main">
      <Link href={homeHref} className="brand"><BotMark /><b>COBBA BOT</b></Link>
      <div className="customer"><small>Customer</small><span>{props.customerName}<i aria-hidden="true">▾</i></span></div>

      <Link href={setupHref} className="nb setup-nav" aria-current={locked || path === '/portal/setup' ? 'page' : undefined}>
        <span className="ico">◎</span><span className="setup-label">Customer set-up</span>
        <span className={badgeClass}>{badgeLabel}</span>
      </Link>

      <div className="group-label">PRODUCTS</div>
      {PRODUCTS.map((p) => {
        if (locked) {
          return (
            <span key={p.key} className="nb-lock" title={LOCK_TIP}>
              <button
                type="button"
                className="nb prod locked"
                disabled
                aria-disabled="true"
                aria-expanded="false"
                title={LOCK_TIP}
              >
                <Image src={p.logo} alt="" width={22} height={22} />
                <span>Cobba <span style={{ color: p.colour }}>{p.name}</span></span>
                <LockIcon />
              </button>
            </span>
          );
        }
        const isOpen = open === p.key;
        const isHere = current === p.key;
        return (
          <div key={p.key}>
            <button
              type="button"
              className="nb prod"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : p.key)}
              style={isHere ? { background: p.colour + '14', borderColor: p.colour + '55' } : undefined}
            >
              <Image src={p.logo} alt="" width={22} height={22} />
              <span>Cobba <span style={{ color: p.colour }}>{p.name}</span></span>
              <span className="chev">▸</span>
            </button>
            {isOpen && (
              <div className="sub">
                {p.items.filter((item) => staff || (item.href !== '/portal/pay/workers' && item.href !== '/portal/pay/offers')).map((i) => {
                  const active = path === i.href;
                  return (
                    <Link key={i.href} href={i.href} aria-current={active ? 'page' : undefined} style={active ? { color: p.colour } : undefined}>
                      <span className="dot" style={active ? { background: p.colour } : undefined} />{i.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      <div className="side-foot">
        {locked ? (
          <span className="nb-lock" title={LOCK_TIP}>
            <button type="button" className="nb locked" disabled aria-disabled="true" title={LOCK_TIP}>
              <span className="ico">⚙</span>Settings
              <LockIcon />
            </button>
          </span>
        ) : (
          <Link href="/portal/settings" className="nb" aria-current={path === '/portal/settings' ? 'page' : undefined}><span className="ico">⚙</span>Settings</Link>
        )}
        <div className="me"><div className="av">{initials}</div><div><b>{props.userName}</b><small>{props.customerName} · {props.role[0].toUpperCase() + props.role.slice(1)}</small></div></div>
      </div>
    </nav>
  );
}
