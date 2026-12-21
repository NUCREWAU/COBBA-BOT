import type { MedicalConnections } from '@/lib/hire/medical-providers';

const BOOKING_LINKS = [
  { id: 'knight-health', href: 'https://knighthealth.pinga.health', label: 'Medical booking link 1' },
  { id: 'knight-health', href: 'https://hub.knighthealth.com.au', label: 'Medical booking link 2' },
  { id: 'sonic-healthplus', href: 'https://portal.sonichealthplus.com.au', label: 'Medical booking link 3' },
  { id: 'safe-work-laboratories', href: 'https://webresults.safeworklaboratories.com.au', label: 'Medical results link' },
  { id: 'jobfit', href: 'https://medimanager2.jobfit.com.au', label: 'Medical booking link 4' },
];

export function MedicalProviders({ connections }: { connections: MedicalConnections; canEdit?: boolean }) {
  return (
    <section className="card pad form-card" id="medical-booking">
      <div className="lab" style={{ color: 'var(--orange)' }}>Medical booking links</div>
      <p className="setup-copy">Use these links when you need to book a pre-employment medical. Cobba can also book from Mobilising.</p>
      <div className="provider-list">
        {BOOKING_LINKS.map((link) => {
          const connected = Boolean(connections[link.id]);
          return (
            <div key={link.href} className="provider-row">
              <div className="grow">
                <b>{link.label}</b>
                <a href={link.href} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 4 }}>Open booking link</a>
              </div>
              {connected ? <span className="pill green">Connected</span> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
