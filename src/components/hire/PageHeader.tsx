import Image from 'next/image';
import Link from 'next/link';
import type { ProductKey } from '@/lib/hire/nav';
import { PRODUCTS } from '@/lib/hire/nav';
import { FlowTracker } from './FlowTracker';
import { AskCobbaButton } from './SectionAssistant';

type HeaderAction = { label: string; href: string };

export function PageHeader(props: { product?: ProductKey; kicker?: string; title: string; sub?: string; action?: HeaderAction; actions?: HeaderAction[] }) {
  const p = props.product ? PRODUCTS.find((x) => x.key === props.product) : undefined;
  const actions = props.actions ?? (props.action ? [props.action] : []);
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
        <div className="ph-actions">
          {actions.map((action) => <Link key={action.href + action.label} href={action.href} className="btn primary">{action.label}</Link>)}
          <AskCobbaButton />
        </div>
      </header>
      {p && <FlowTracker />}
    </>
  );
}
