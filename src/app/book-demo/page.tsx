import { InterestForm } from "@/components/marketing/interest-form";

export default function BookDemoPage() {
  return (
    <InterestForm
      kicker="Book a demo"
      title="See a mobe run itself"
      accent="itself"
      body="Tell us how many mobilisations you run. This form stays in the browser. It does not email anyone."
      submitLabel="Request a demo"
    />
  );
}
