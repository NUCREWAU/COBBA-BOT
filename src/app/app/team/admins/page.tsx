import { requireNucrewTeam } from '@/lib/hire/team-gate';
import { ADMIN_ROLE_LABEL, listLaunchAdmins } from '@/lib/hire/admin-users';

export const metadata = { title: 'Team admins' };

export default async function TeamAdminsPage() {
  await requireNucrewTeam();
  const admins = listLaunchAdmins();
  return (
    <>
      <h1>Team admins</h1>
      <p className="setup-copy">Ten NUCREW staff are pre-loaded for launch day. No invite email has been sent. Send invite stays held until launch day.</p>
      <section className="card admin-roster" aria-label="NUCREW admins">
        <div className="card-h">Ready for launch<small>{admins.length}</small></div>
        <ul className="admin-list">
          {admins.map((admin) => (
            <li key={admin.email} className="admin-row">
              <div className="admin-who">
                <b>{admin.fullName}</b>
                <span>{admin.positionTitle}</span>
                <span>{admin.email}</span>
              </div>
              <div className="admin-meta">
                <span className={`pill ${admin.role === 'super_admin' ? 'orange' : admin.role === 'mobilisation_admin' ? 'blue' : 'green'}`}>{ADMIN_ROLE_LABEL[admin.role]}</span>
                <span className="pill green">Ready for launch</span>
                <button type="button" className="btn ghost" disabled aria-disabled="true" title="Held until launch day">Send invite</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
