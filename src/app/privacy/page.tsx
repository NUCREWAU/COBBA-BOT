import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { redirectMarketingWhenComingSoon } from "@/lib/coming-soon";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy | Cobba Bot", description: "How Cobba Bot stores mobilisation data in Sydney." };

export default function PrivacyPage() {
  redirectMarketingWhenComingSoon();
  return (
    <LegalPage kicker="Privacy" title="Your data is stored in Sydney, Australia.">
      <p>Cobba Bot is run from Perth. Customer records are stored in Sydney, Australia.</p>
      <p>We keep the account details you give us, and the candidate, document and message records your team enters so a mobilisation can run. Your team sees your company’s records. We do not sell them.</p>
      <p>If you join the waitlist, we keep the work email you give us, and your name and company if you add them, so our team can speak with you about signing up.</p>
      <p>Messages to candidates and referees go by SMS and email, in your company name. Cobba Bot does not make phone calls.</p>
      <h2>Overseas processing for AI features</h2>
      <p>Australian Privacy Principle 8 covers disclosure of personal information to an overseas recipient. Cobba Bot’s assistant and document workflows use a third-party AI provider. That provider may process some data outside Australia.</p>
      <p>What is sent is minimised. Assistant questions are answered from your company’s mobilisation records. Where a name is not needed, the assistant uses a candidate ID. A document is sent only when the task needs that file, for example to crop, rotate, or read a page.</p>
      <p>Passwords, bank details, tax file numbers, dates of birth, and passport numbers are masked or left out before anything is sent to the AI provider. Those fields stay in the Sydney records.</p>
      <p>The overseas processing is only to power assistant queries and document workflows. It is not used to sell personal information, and it is not used to make phone calls.</p>
      <p>To ask for a copy or a correction, email <a href={`mailto:${site.email}`}>{site.email}</a>. ABN {site.abn}. {site.street}, {site.locality} {site.region} {site.postcode}.</p>
    </LegalPage>
  );
}
