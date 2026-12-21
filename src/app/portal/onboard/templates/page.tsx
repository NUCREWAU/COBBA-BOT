import Link from 'next/link';
import { requireMember } from '@/lib/hire/session';
import { PageHeader } from '@/components/hire/PageHeader';
import { addTemplateItem, createTemplate, duplicateTemplate, saveTemplate } from '@/lib/hire/onboard-actions';
import { sectionLabel } from '@/lib/hire/onboard-catalog';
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
      <PageHeader product="onboard" title="Create a new template" sub="Build, edit or duplicate a mobilisation template in the seven numbered sections." actions={[...ONBOARD_ACTIONS]} />
      <div className="cols">
        <section className="card c1">
          <div className="card-h">Your templates</div>
          {templates.map((template) => (
            <Link key={template.id} href={`/portal/onboard/templates?t=${template.id}`} className="list-row" aria-current={template.id === current?.id ? 'page' : undefined}>
              <div className="grow"><b>{template.name}</b><small>{template.sections.reduce((sum, section) => sum + section.items.length, 0)} items</small></div>
            </Link>
          ))}
          <div className="pad"><form action={createTemplate}><button type="submit" className="btn primary">+ Set up a new template</button></form></div>
        </section>
        {current && (
          <div className="c2" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <form action={saveTemplate} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input type="hidden" name="templateId" value={current.id} />
              <label className="fld"><span>Template name</span><input name="name" required maxLength={80} defaultValue={current.name} /></label>
              {current.sections.map((section) => (
                <section key={section.n} className="tpl-section">
                  <h2>{sectionLabel(section)}</h2>
                  {section.items.map((item) => (
                    <label key={item.id} className="fld"><span>Item</span><input name={`item-${item.id}`} defaultValue={item.title} maxLength={160} /></label>
                  ))}
                </section>
              ))}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="submit" className="btn primary">Save template</button>
              </div>
            </form>
            <form action={duplicateTemplate}>
              <input type="hidden" name="templateId" value={current.id} />
              <button type="submit" className="btn ghost">Duplicate template</button>
            </form>
            <form action={addTemplateItem} className="card pad" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
              <input type="hidden" name="templateId" value={current.id} />
              <label className="fld"><span>Section</span>
                <select name="section" defaultValue="3">
                  {current.sections.map((section) => <option key={section.n} value={section.n}>{sectionLabel(section)}</option>)}
                </select>
              </label>
              <label className="fld" style={{ flex: '1 1 220px' }}><span>Add an item</span><input name="title" required maxLength={160} placeholder="e.g. Site C induction form" /></label>
              <button type="submit" className="btn ghost">Add item</button>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
