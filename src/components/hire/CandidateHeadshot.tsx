export function CandidateHeadshot({ first, last, size = 'sm' }: { first: string; last: string; size?: 'sm' | 'lg' }) {
  const initials = `${first.slice(0, 1)}${last.slice(0, 1)}`.toUpperCase();
  return <span className={size === 'lg' ? 'av headshot lg' : 'av headshot'} aria-hidden="true">{initials}</span>;
}
