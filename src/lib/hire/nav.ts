export type ProductKey = 'hire' | 'onboard' | 'pay';

export const BRAND = {
  orange: '#F26B1D',
  hire: '#7CC4FF',
  onboard: '#F26B1D',
  pay: '#43D9A3',
} as const;

export type NavItem = { href: string; label: string };
export type Product = { key: ProductKey; name: string; colour: string; logo: string; items: NavItem[] };

/** The left-hand menu. Locked in: Customer set-up on top, three products with drop-downs, Settings at the bottom. */
export const PRODUCTS: Product[] = [
  {
    key: 'hire', name: 'Hire', colour: BRAND.hire, logo: '/brand/cobba-hire.png',
    items: [
      { href: '/portal/hire', label: 'Overview' },
      { href: '/portal/hire/lodge', label: 'Lodge a vacancy' },
      { href: '/portal/hire/vacancies', label: 'Live vacancies' },
      { href: '/portal/hire/shortlist', label: 'Shortlist' },
      { href: '/portal/hire/interviews', label: 'Interviews' },
      { href: '/portal/hire/hired', label: 'Hired' },
    ],
  },
  {
    key: 'onboard', name: 'Onboard', colour: BRAND.onboard, logo: '/brand/cobba-onboard.png',
    items: [
      { href: '/portal/onboard', label: 'Overview' },
      { href: '/portal/onboard/templates', label: 'Checklist templates' },
      { href: '/portal/onboard/add', label: 'Add a new hire' },
      { href: '/portal/onboard/mobilising', label: 'Mobilising' },
    ],
  },
  {
    key: 'pay', name: 'Pay', colour: BRAND.pay, logo: '/brand/cobba-pay.png',
    items: [
      { href: '/portal/pay', label: 'Overview' },
      { href: '/portal/pay/offer', label: 'Enter offer' },
      { href: '/portal/pay/offers', label: 'Pending offers' },
      { href: '/portal/pay/workers', label: 'Payroll ready' },
      { href: '/portal/pay/timesheets', label: 'Timesheets' },
    ],
  },
];

export type FlowStep = { label: string; href?: string };

/** The step tracker shown across the top of every product page. */
export const FLOWS: Record<ProductKey, { steps: FlowStep[]; next?: { label: string; href: string; colour: string } }> = {
  hire: {
    steps: [
      { label: 'Lodge', href: '/portal/hire/lodge' },
      { label: 'Team checks ad' },
      { label: 'Cobba searches', href: '/portal/hire/vacancies' },
      { label: 'Shortlist', href: '/portal/hire/shortlist' },
      { label: 'Interview', href: '/portal/hire/interviews' },
      { label: 'Hired', href: '/portal/hire/hired' },
    ],
    next: { label: 'Cobba Onboard', href: '/portal/onboard', colour: BRAND.onboard },
  },
  onboard: {
    steps: [
      { label: 'Added or hired', href: '/portal/onboard/add' },
      { label: 'Mobilising', href: '/portal/onboard/mobilising' },
      { label: 'Mobe pack', href: '/portal/onboard/mobilising' },
    ],
    next: { label: 'Cobba Pay', href: '/portal/pay', colour: BRAND.pay },
  },
  pay: {
    steps: [
      { label: 'Account approved', href: '/portal/setup' },
      { label: 'Enter offer', href: '/portal/pay/offer' },
      { label: 'Pending', href: '/portal/pay/offers' },
      { label: 'Payroll ready', href: '/portal/pay/workers' },
      { label: 'Timesheets', href: '/portal/pay/timesheets' },
    ],
  },
};

export function productFor(pathname: string): Product | undefined {
  return PRODUCTS.find((p) => pathname === `/portal/${p.key}` || pathname.startsWith(`/portal/${p.key}/`));
}

export function isOverviewPath(pathname: string) {
  return pathname === '/portal/hire' || pathname === '/portal/onboard' || pathname === '/portal/pay';
}
