import { candidateName } from '@/lib/hire/format';
import type { StageCandidate } from '@/lib/hire/data';
import { CandidateCvName, ViewCvButton } from './CvViewer';

const GROUPS = [
  { stage: 'shortlisted', label: 'Shortlisted' },
  { stage: 'interested', label: 'Interested' },
  { stage: 'contacted', label: 'Contacted' },
] as const;

export function StageCandidates({ rows }: { rows: StageCandidate[] }) {
  return (
    <section className="card cv-groups">
      {GROUPS.map((group) => {
        const people = rows.filter((row) => row.stage === group.stage);
        return (
          <div key={group.stage} className="cv-group">
            <div className="card-h" style={{ fontSize: 14.5 }}>{group.label} · {people.length} shown</div>
            {people.length === 0 && <div className="pad" style={{ color: 'var(--muted)', fontSize: 14 }}>No one {group.label.toLowerCase()} yet.</div>}
            {people.map((row) => (
              <div key={row.id} className="cv-row">
                <div className="grow">
                  <div className="cv-row-name">
                    <CandidateCvName candidate={row.candidate} />
                    <ViewCvButton candidate={row.candidate} />
                  </div>
                  <small>{row.headline || row.candidate.role || candidateName(row.candidate)}</small>
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}
