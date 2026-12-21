import Image from 'next/image';
import Link from 'next/link';
import type { ProductKey } from '@/lib/hire/nav';
import { PRODUCTS } from '@/lib/hire/nav';
import { FlowTracker } from './FlowTracker';

export function PageHeader(props: { product?: ProductKey; kicker?: string; title: string; sub?: string; action?: { label: string; href: string } }) {
  const p = props.product ? PRODUCTS.find((x) => x.key === props.product) : undefined;
  return (
    <>
      <header className="ph">
        <div className="ph-l">
          {p && <Image src={p.logo} alt="" width={44} height={44} />}
          <div>
            <div className="kicker">{props.kicker ?? (p ? `Cobba ${p.name}` : '')}</div>
            <h1>{props.title}</h1>
            {props.sub && <p>{props.sub}</p>}
          </div>
        </div>
        {props.action && <Link href={props.action.href} className="btn primary">{props.action.label}</Link>}
      </header>
      {p && <FlowTracker />}
    </>
  );
}
