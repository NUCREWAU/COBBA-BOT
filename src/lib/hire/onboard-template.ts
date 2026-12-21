/** Default 27-item Cobba Onboard template shown on the client portal. */
export const ONBOARD_TEMPLATE = [
  {
    step: 'Mobilising',
    items: [
      'Personal details',
      'Registration',
      'Address',
      'Emergency contact',
      'TFN declaration',
      'Super choice',
      'Bank details',
      'Availability',
      'Privacy and signature',
      'Statutory declaration',
    ],
  },
  {
    step: 'Documents and checks',
    items: [
      'Right to work',
      'Drivers licence',
      'Tickets and licences',
      'Police check consent',
      'Referee details',
      'Reference 1',
      'Reference 2',
    ],
  },
  {
    step: 'Medicals',
    items: [
      'Medical declaration',
      'Pre-employment medical',
      'Drug and alcohol screen',
      'Fitness for the role',
    ],
  },
  {
    step: 'Mobe pack',
    items: [
      'PPE sizes',
      'Travel',
      'Site access',
      'Flights',
      'Accommodation',
      'First-day details',
    ],
  },
] as const;

export const ONBOARD_TEMPLATE_COUNT = ONBOARD_TEMPLATE.reduce((sum, group) => sum + group.items.length, 0);
