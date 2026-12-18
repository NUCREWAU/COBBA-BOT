import Link from "next/link";

const STEPS = [
  { n: "1", label: "Create Checklist", href: "/app/setup" },
  { n: "2", label: "Upload Forms", href: "/app/setup" },
  { n: "3", label: "Add Employee", href: "/app/people" },
  { n: "4", label: "Deploy", href: "/app/mobilisation" },
] as const;

export function LaunchStrip({ done }: { done: [boolean, boolean, boolean, boolean] }) {
  const current = done.findIndex((step) => !step);
  return (
    <ol className="launch-strip" aria-label="Onboarding launch steps">
      {STEPS.map((step, index) => {
        const state = done[index] ? "is-done" : index === current ? "is-now" : "";
        return (
          <li key={step.n} className={state}>
            <Link href={step.href}>
              <span>{step.n}. {step.label}</span>
              <em>{done[index] ? "Done" : index === current ? "Next" : "Waiting"}</em>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
