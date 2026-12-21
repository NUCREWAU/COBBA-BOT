import { PageHeader } from '@/components/hire/PageHeader';
import { ONBOARD_TEMPLATE, ONBOARD_TEMPLATE_COUNT } from '@/lib/hire/onboard-template';

export const metadata = { title: 'Templates' };

export default function Templates() {
  return (
    <>
      <PageHeader product="onboard" title="Templates" sub={`The default mobilisation template. ${ONBOARD_TEMPLATE_COUNT} items, chased by SMS and email.`} action={{ label: '+ Add a new hire', href: '/portal/onboard/new' }} />
      <div className="cols">
        {ONBOARD_TEMPLATE.map((group, groupIndex) => {
          const start = ONBOARD_TEMPLATE.slice(0, groupIndex).reduce((sum, row) => sum + row.items.length, 0);
          return (
            <section key={group.step} className="card c1" style={{ flexBasis: 280 }}>
              <div className="card-h">{group.step}<small>{group.items.length} items</small></div>
              {group.items.map((item, index) => (
                <div key={item} className="list-row">
                  <div className="grow"><b>{item}</b><small>Item {start + index + 1} of {ONBOARD_TEMPLATE_COUNT}</small></div>
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}
