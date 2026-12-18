import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy | Cobba Bot", description: "How Cobba Bot stores mobilisation data in Sydney." };

export default function PrivacyPage() {
  return (
    <LegalPage kicker="Privacy" title="Your data stays in Australia.">
      <p>Cobba Bot is run from Perth. Customer records are stored in Sydney, Australia.</p>
      <p>We keep the account details you give us, and the candidate, document and message records your team enters so a mobilisation can run. Your team sees your company’s records. We do not sell them.</p>
      <p>Messages to candidates and referees go by SMS and email, in your company name. Cobba Bot does not make phone calls.</p>
      <p>To ask for a copy or a correction, email <a href={`mailto:${site.email}`}>{site.email}</a>. ABN {site.abn}. {site.street}, {site.locality} {site.region} {site.postcode}.</p>
    </LegalPage>
  );
}
