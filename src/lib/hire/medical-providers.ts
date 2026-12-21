export type MedicalProvider = {
  id: string;
  name: string;
  portals: { label: string; href: string }[];
};

/** Public medical provider portals. Names and URLs only — no credentials. */
export const MEDICAL_PROVIDERS: MedicalProvider[] = [
  {
    id: 'knight-health',
    name: 'Knight Health',
    portals: [
      { label: 'Knight Health booking', href: 'https://knighthealth.pinga.health' },
      { label: 'Knight Health hub', href: 'https://hub.knighthealth.com.au' },
    ],
  },
  {
    id: 'sonic-healthplus',
    name: 'Sonic HealthPlus',
    portals: [{ label: 'Sonic HealthPlus portal', href: 'https://portal.sonichealthplus.com.au' }],
  },
  {
    id: 'safe-work-laboratories',
    name: 'Safe Work Laboratories',
    portals: [{ label: 'Safe Work Laboratories results', href: 'https://webresults.safeworklaboratories.com.au' }],
  },
  {
    id: 'jobfit',
    name: 'Jobfit',
    portals: [{ label: 'Jobfit portal', href: 'https://medimanager2.jobfit.com.au' }],
  },
];

export type MedicalConnections = Record<string, boolean>;

export function defaultMedicalConnections(demo: boolean): MedicalConnections {
  return Object.fromEntries(MEDICAL_PROVIDERS.map((provider) => [provider.id, demo && (provider.id === 'knight-health' || provider.id === 'sonic-healthplus')]));
}
