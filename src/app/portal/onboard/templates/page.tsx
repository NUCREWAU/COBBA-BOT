import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { TemplateBuilder } from '@/components/hire/TemplateBuilder';
import { createTemplate } from '@/lib/hire/onboard-actions';
import { templateDisplayName, templateItems } from '@/lib/hire/onboard-catalog';
import { ONBOARD_ACTIONS } from '@/lib/hire/onboard-view';
import { loadOnboard } from '@/lib/hire/portal-state';
import { getSites } from '@/lib/hire/data';

export const metadata = { title: 'Checklist templates' };

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const me = await requireMember();
  const { t } = await searchParams;
  const [{ templates }, sites] = await Promise.all([loadOnboard(me.customerId), getSites(me.customerId)]);
  const current = templates.find((template) => template.id === t) ?? templates[0];
  const roles = [...new Set(templates.map((template) => template.role).filter((role): role is string => Boolean(role)))];

  return (
    <>
      <PageHeader product="onboard" title="Checklist templates" sub="Build the checklist for a site and role." actions={[...ONBOARD_ACTIONS]} />
      <div className="cols">
        <section className="card c1">
          <div className="card-h">Your templates</div>
          {templates.map((template) => (
            <Link key={template.id} href={`/portal/onboard/templates?t=${template.id}`} className="list-row" aria-current={template.id === current?.id ? 'page' : undefined}>
              <div className="grow"><b>{templateDisplayName(template)}</b><small>{templateItems(template).length} items</small></div>
            </Link>
          ))}
          <div className="pad"><form action={createTemplate}><button type="submit" className="btn primary">+ New template</button></form></div>
        </section>
        {current && (
          <div className="c2">
            <TemplateBuilder key={current.id} template={current} canEdit={me.role !== 'viewer'} sites={sites.map((site) => site.name)} roles={roles.length ? roles : ['Site Supervisor', 'Fitter', 'Electrician', 'Boilermaker']} />
          </div>
        )}
      </div>
    </>
  );
}
