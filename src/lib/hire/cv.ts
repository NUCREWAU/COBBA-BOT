export type CandidateCv = {
  id: string;
  first_name: string;
  last_initial: string;
  headline?: string | null;
  role?: string | null;
  location?: string | null;
  hasFile?: boolean;
  form?: { label: string; value: string }[];
};

export function candidateCvHref(candidateId: string, download = false) {
  const params = new URLSearchParams({ candidate: candidateId });
  if (download) params.set('download', '1');
  return `/api/portal/hire/cv?${params.toString()}`;
}

export function cvFileName(candidate: { first_name: string; last_initial: string }) {
  const initial = candidate.last_initial.replace(/[^A-Za-z]/g, '').slice(0, 1) || 'C';
  const first = candidate.first_name.replace(/[^A-Za-z]/g, '') || 'Candidate';
  return `${first}-${initial}-CV.pdf`;
}
