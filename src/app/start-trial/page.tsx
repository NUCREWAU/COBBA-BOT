import { InterestForm } from "@/components/marketing/interest-form";

export default function StartTrialPage() {
  return (
    <InterestForm
      kicker="7-day trial"
      title="Start on the next mobe"
      accent="next"
      body="Card billing is not connected in this foundation. Leave your details and nothing is charged or emailed."
      submitLabel="Save my details"
    />
  );
}
