import { setMedicalProvider } from '@/lib/hire/medical-actions';
import { MEDICAL_PROVIDERS, type MedicalConnections } from '@/lib/hire/medical-providers';

export function MedicalProviders({ connections, canEdit }: { connections: MedicalConnections; canEdit: boolean }) {
  return (
    <section className="card pad form-card" id="medical-providers">
      <div className="lab" style={{ color: 'var(--orange)' }}>Medical provider portals</div>
      <p className="setup-copy">Choose which Australian medical portals COBBA BOT uses for bookings and results. Connection is a status only. Portal sign-in stays with the provider.</p>
      <div className="provider-list">
        {MEDICAL_PROVIDERS.map((provider) => {
          const connected = Boolean(connections[provider.id]);
          return (
            <div key={provider.id} className="provider-row">
              <div className="grow">
                <b>{provider.name}</b>
                <small>{connected ? 'Connected' : 'Not connected'}</small>
                <div className="provider-links">
                  {provider.portals.map((portal) => (
                    <a key={portal.href} href={portal.href} target="_blank" rel="noreferrer">Open provider portal · {portal.label}</a>
                  ))}
                </div>
              </div>
              <span className={connected ? 'pill green' : 'pill grey'}>{connected ? 'Connected' : 'Not connected'}</span>
              {canEdit && (
                <form action={setMedicalProvider}>
                  <input type="hidden" name="providerId" value={provider.id} />
                  <input type="hidden" name="connected" value={connected ? '0' : '1'} />
                  <button type="submit" className={connected ? 'btn ghost' : 'btn primary'}>{connected ? 'Disconnect' : 'Connect'}</button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
