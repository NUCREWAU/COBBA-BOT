import Link from "next/link";

export function StageFlow({
  businessComplete,
  templateCount,
  activeCount,
}: {
  businessComplete: boolean;
  templateCount: number;
  activeCount: number;
}) {
  const stage2Ready = businessComplete && templateCount > 0;
  const current = !businessComplete ? 1 : !stage2Ready ? 2 : 3;
  return (
    <ol className="stage-flow" aria-label="Customer onboarding stages">
      <li className={businessComplete ? "is-done" : current === 1 ? "is-now" : ""}>
        <Link href="/app/setup/business">
          <span className="stage-kicker">Stage 1</span>
          <strong>Business Setup</strong>
          <em>{businessComplete ? "Complete" : "Required first"}</em>
          <b className={businessComplete ? "stage-badge is-green" : "stage-badge"}>{businessComplete ? "✓" : "1"}</b>
        </Link>
      </li>
      <li className={stage2Ready ? "is-done" : current === 2 ? "is-now" : ""}>
        <Link href={businessComplete ? "/app/setup" : "/app/setup/business"}>
          <span className="stage-kicker">Stage 2</span>
          <strong>Template Builder</strong>
          <em>{templateCount === 1 ? "1 saved template" : `${templateCount} saved templates`}</em>
          <b className={stage2Ready ? "stage-badge is-green" : "stage-badge"}>{stage2Ready ? "✓" : "2"}</b>
        </Link>
      </li>
      <li className={current === 3 ? "is-now" : ""}>
        <Link href={businessComplete ? "/app/people" : "/app/setup/business"}>
          <span className="stage-kicker">Stage 3</span>
          <strong>Add New Hire</strong>
          <em>{activeCount === 1 ? "1 active onboarding" : `${activeCount} active onboardings`}</em>
          <b className="stage-badge">{activeCount}</b>
        </Link>
        {businessComplete ? (
          <Link className="stage-cta" href="/app/people">+ Add New Hire</Link>
        ) : null}
      </li>
    </ol>
  );
}
