export type SupervisorContact = {
  name: string;
  position: string;
  mobile: string;
  email: string;
};

export type SupervisorPair = {
  supervisor1: SupervisorContact;
  supervisor2: SupervisorContact;
};

export const DEMO_SUPERVISORS: SupervisorPair = {
  supervisor1: { name: 'Sam Lee', position: 'Hiring Manager', mobile: '0400 111 222', email: 'sam.lee@example.com' },
  supervisor2: { name: 'Alex Chen', position: 'Mobilisation Contact', mobile: '0400 333 444', email: 'alex.chen@example.com' },
};

export function blankSupervisor(): SupervisorContact {
  return { name: '', position: '', mobile: '', email: '' };
}

export function supervisorFilled(contact: SupervisorContact | null | undefined) {
  return Boolean(contact?.name?.trim() && contact.position?.trim() && contact.mobile?.trim() && contact.email?.trim());
}

export function supervisorsComplete(pair: Partial<SupervisorPair> | null | undefined) {
  return supervisorFilled(pair?.supervisor1) && supervisorFilled(pair?.supervisor2);
}

export function cleanSupervisor(contact: Partial<SupervisorContact> | null | undefined): SupervisorContact {
  return {
    name: String(contact?.name ?? '').trim().slice(0, 80),
    position: String(contact?.position ?? '').trim().slice(0, 80),
    mobile: String(contact?.mobile ?? '').trim().slice(0, 40),
    email: String(contact?.email ?? '').trim().slice(0, 200),
  };
}

export function resolvedSupervisors(saved: Partial<SupervisorPair> | null | undefined, demo: boolean): SupervisorPair {
  const supervisor1 = cleanSupervisor(saved?.supervisor1);
  const supervisor2 = cleanSupervisor(saved?.supervisor2);
  if (supervisorsComplete({ supervisor1, supervisor2 })) return { supervisor1, supervisor2 };
  if (demo) return DEMO_SUPERVISORS;
  return {
    supervisor1: supervisorFilled(supervisor1) ? supervisor1 : blankSupervisor(),
    supervisor2: supervisorFilled(supervisor2) ? supervisor2 : blankSupervisor(),
  };
}

export function supervisorLine(contact: SupervisorContact) {
  return [contact.name, contact.position, contact.mobile, contact.email].filter(Boolean).join(' · ');
}
