// Cobba Bot suite: the features shown in the landing and login ring.
// Edit the wording here only. Keep 8 items per pillar so the ring stays evenly spaced.

export type PillarKey = 'hire' | 'onboard' | 'pay';

export interface Pillar {
  key: PillarKey;
  name: 'HIRE' | 'ONBOARD' | 'PAY';
  verb: string; // shown under the ring, e.g. "FINDS THEM"
  color: string; // brand colour of the division
  logo: string; // path in /public
  items: string[]; // exactly 8
}

export const PILLAR_ORDER: PillarKey[] = ['hire', 'onboard', 'pay'];

export const PILLARS: Record<PillarKey, Pillar> = {
  hire: {
    key: 'hire',
    name: 'HIRE',
    verb: 'FINDS THEM',
    color: '#7CC4FF',
    logo: '/brand/cobba-hire.png',
    items: [
      'Job ads',
      'Our talent network and your own database',
      'CV screening 24/7',
      'SMS & email',
      'Branded forms',
      'Reference checks',
      'Interview booking',
      'AI assistant',
    ],
  },
  onboard: {
    key: 'onboard',
    name: 'ONBOARD',
    verb: 'ONBOARDS THEM',
    color: '#F26B1D',
    logo: '/brand/cobba-onboard.png',
    items: [
      'E-signatures',
      'Smart forms',
      'Background checks',
      'Right to work (VEVO)',
      'Licence checks',
      'Medical bookings',
      'Inductions',
      'Mobe Pack',
    ],
  },
  pay: {
    key: 'pay',
    name: 'PAY',
    verb: 'PAYS THEM',
    color: '#43D9A3',
    logo: '/brand/cobba-pay.png',
    items: [
      'Payroll',
      'Awards & penalties',
      'Bank, tax & super',
      'Contracts & WHS',
      'Timesheets',
      'Payroll ready',
      'White-label portal',
      'Data in Australia',
    ],
  },
};
