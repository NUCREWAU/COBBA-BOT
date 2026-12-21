/** Pre-loaded NUCREW / COBBA BOT admins. No invite email is sent from this list. */

export const ADMIN_ROLES = ['super_admin', 'mobilisation_admin', 'recruitment_admin', 'support_admin'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export type AdminUser = {
  email: string;
  fullName: string;
  positionTitle: string;
  role: AdminRole;
  status: 'ready_for_launch';
};

export const ADMIN_ROLE_LABEL: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  mobilisation_admin: 'Mobilisation Admin',
  recruitment_admin: 'Recruitment Admin',
  support_admin: 'Support Admin',
};

export const LAUNCH_ADMINS: AdminUser[] = [
  { fullName: 'Matt Spurling', email: 'matt@nucrew.com.au', positionTitle: 'Director', role: 'super_admin', status: 'ready_for_launch' },
  { fullName: 'Tim Radcliffe', email: 'tim@nucrew.com.au', positionTitle: 'Director', role: 'super_admin', status: 'ready_for_launch' },
  { fullName: 'Katie Truphet', email: 'katie@nucrew.com.au', positionTitle: 'Manager', role: 'super_admin', status: 'ready_for_launch' },
  { fullName: 'Jane Ligeralde', email: 'jane@nucrew.com.au', positionTitle: 'Mobilisation Manager', role: 'mobilisation_admin', status: 'ready_for_launch' },
  { fullName: 'Dustine Roxas', email: 'dustine@nucrew.com.au', positionTitle: 'Mobilisation Consultant', role: 'mobilisation_admin', status: 'ready_for_launch' },
  { fullName: 'Faye Jiongco', email: 'faye@nucrew.com.au', positionTitle: 'Mobilisation Consultant', role: 'mobilisation_admin', status: 'ready_for_launch' },
  { fullName: 'Justin Garcia', email: 'justin@nucrew.com.au', positionTitle: 'Recruitment Consultant', role: 'recruitment_admin', status: 'ready_for_launch' },
  { fullName: 'Kimberly Tolentino', email: 'kimberly@nucrew.com.au', positionTitle: 'Recruitment Consultant', role: 'recruitment_admin', status: 'ready_for_launch' },
  { fullName: 'Thomas Cathcart', email: 'thomas@nucrew.com.au', positionTitle: 'Recruitment Consultant', role: 'recruitment_admin', status: 'ready_for_launch' },
  { fullName: 'Gemma Andrews', email: 'gemma@nucrew.com.au', positionTitle: 'Recruitment Consultant', role: 'recruitment_admin', status: 'ready_for_launch' },
];

export function listLaunchAdmins() {
  return LAUNCH_ADMINS;
}
