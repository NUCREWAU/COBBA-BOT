import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { TemplateBuilder } from '@/components/hire/TemplateBuilder';
import { createTemplate } from '@/lib/hire/onboard-actions';
import { templateDisplayName, templateItems } from '@/lib/hire/onboard-catalog';
import { ONBOARD_ACTIONS } from '@/lib/hire/onboard-view';
import { loadOnboard } from '@/lib/hire/portal-state';

export const metadata = { title: 'Create a new template' };

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const me = await requireMember();
  const { t } = await searchParams;
  const { templates } = await loadOnboard(me.customerId);
  const current = templates.find((template) => template.id === t) ?? templates[0];

  return (
    <>
      <PageHeader product="onboard" title="Create a new template" sub="Build the checklist here. Client, site and role stay on this page." actions={[...ONBOARD_ACTIONS]} />
      <div className="cols">
        <section className="card c1">
          <div className="card-h">Your templates</div>
          {templates.map((template) => (
            <Link key={template.id} href={`/portal/onboard/templates?t=${template.id}`} className="list-row" aria-current={template.id === current?.id ? 'page' : undefined}>
              <div className="grow"><b>{templateDisplayName(template)}</b><small>{templateItems(template).length} items</small></div>
            </Link>
          ))}
          <div className="pad"><form action={createTemplate}><button type="submit" className="btn primary">+ Set up a new template</button></form></div>
        </section>
        {current && (
          <div className="c2">
            <TemplateBuilder key={current.id} template={current} canEdit={me.role !== 'viewer'} />
          </div>
        )}
      </div>
    </>
  );
}
