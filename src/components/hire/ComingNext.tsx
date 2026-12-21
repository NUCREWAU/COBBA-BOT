import { PageHeader } from './PageHeader';
import type { ProductKey } from '@/lib/hire/nav';

/** Cobba Onboard and Cobba Pay: the structure is in place, the screens come next. */
export function ComingNext({ product, title, sub, points }: { product: ProductKey; title: string; sub: string; points: string[] }) {
  return (
    <>
      <PageHeader product={product} title={title} sub={sub} />
      <section className="card pad" style={{ maxWidth: 760 }}>
        <div className="lab" style={{ color: 'var(--accent)' }}>Coming next</div>
        <div className="ticks">{points.map((p) => <div key={p}>{p}</div>)}</div>
      </section>
    </>
  );
}
