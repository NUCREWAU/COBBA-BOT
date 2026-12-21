'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PRODUCTS, productFor, type ProductKey } from '@/lib/hire/nav';
import { BotMark } from './BotMark';

export function Sidebar(props: { customerName: string; userName: string; role: string; setupDone: number; setupTotal: number }) {
  const path = usePathname();
  const current = productFor(path)?.key;
  const [open, setOpen] = useState<ProductKey | null>(current ?? 'hire');
  useEffect(() => { if (current) setOpen(current); }, [current]);
  const initials = props.userName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <nav className="side" aria-label="Main">
      <Link href="/portal/hire" className="brand"><BotMark /><b>COBBA BOT</b></Link>
      <div className="customer"><small>Customer</small><span>{props.customerName}<i aria-hidden="true">▾</i></span></div>

      <Link href="/portal/setup" className="nb" aria-current={path === '/portal/setup' ? 'page' : undefined}>
        <span className="ico">◎</span>Customer set-up
        <span className={props.setupDone === props.setupTotal ? 'badge green' : 'badge'}>Set-up {props.setupDone}/{props.setupTotal}</span>
      </Link>

      <div className="group-label">PRODUCTS</div>
      {PRODUCTS.map((p) => {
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
                {p.items.map((i) => {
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
        <Link href="/portal/settings" className="nb" aria-current={path === '/portal/settings' ? 'page' : undefined}><span className="ico">⚙</span>Settings</Link>
        <div className="me"><div className="av">{initials}</div><div><b>{props.userName}</b><small>{props.customerName} · {props.role[0].toUpperCase() + props.role.slice(1)}</small></div></div>
      </div>
    </nav>
  );
}
