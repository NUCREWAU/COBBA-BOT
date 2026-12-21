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
      { href: '/portal/onboard/add', label: 'Add a new hire' },
      { href: '/portal/onboard/mobilising', label: 'Mobilising' },
      { href: '/portal/onboard/documents', label: 'Documents and checks' },
      { href: '/portal/onboard/medicals', label: 'Medicals' },
      { href: '/portal/onboard/mobe-packs', label: 'Mobe packs' },
    ],
  },
  {
    key: 'pay', name: 'Pay', colour: BRAND.pay, logo: '/brand/cobba-pay.png',
    items: [
      { href: '/portal/pay', label: 'Overview' },
      { href: '/portal/pay/offers', label: 'Offers to enter' },
      { href: '/portal/pay/workers', label: 'Workers on payroll' },
      { href: '/portal/pay/timesheets', label: 'Timesheets' },
      { href: '/portal/pay/invoices', label: 'Invoices' },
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
      { label: 'Added or hired', href: '/portal/onboard' },
      { label: 'Mobilising', href: '/portal/onboard/mobilising' },
      { label: 'Documents and checks', href: '/portal/onboard/documents' },
      { label: 'Medicals', href: '/portal/onboard/medicals' },
      { label: 'Mobe pack', href: '/portal/onboard/mobe-packs' },
    ],
    next: { label: 'Cobba Pay', href: '/portal/pay', colour: BRAND.pay },
  },
  pay: {
    steps: [
      { label: 'Enter offer', href: '/portal/pay/offers' },
      { label: 'Payroll ready', href: '/portal/pay/workers' },
      { label: 'Timesheets', href: '/portal/pay/timesheets' },
      { label: 'Invoices', href: '/portal/pay/invoices' },
    ],
  },
};

export function productFor(pathname: string): Product | undefined {
  return PRODUCTS.find((p) => pathname === `/portal/${p.key}` || pathname.startsWith(`/portal/${p.key}/`));
}
