import { FLOWS } from "../src/lib/hire/nav";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const labels = FLOWS.hire.steps.map((step) => step.label);
assert(labels.join(" → ") === "Lodge → Cobba searches → Team checks ad → Shortlist → Interview → Hired", `hire flow order is ${labels.join(" → ")}`);
assert(FLOWS.hire.steps[1]?.href === "/portal/hire/vacancies", "Cobba searches should open live vacancies");

console.log("hire flow ok");
