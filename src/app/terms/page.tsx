import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { redirectMarketingWhenComingSoon } from "@/lib/coming-soon";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Terms | Cobba Bot", description: "The terms for using Cobba Bot." };

export default function TermsPage() {
  redirectMarketingWhenComingSoon();
  return (
    <LegalPage kicker="Terms" title="The short version.">
      <p>Cobba Bot is software for your team. You are responsible for the people you add and for the SMS and email you ask it to send. It does not make phone calls.</p>
      <p>Plans are Bronze at $1,500, Silver at $3,000 and Gold at $5,500 / 4 wks, AUD + GST. Bronze and Silver include Cobba Hire and Cobba Onboard. Gold also includes Cobba Pay. The full package matrix is on the pricing page. Join the waitlist and our team will speak with you about signing up.</p>
      <p>These terms are governed by the laws of Western Australia. Questions go to <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
    </LegalPage>
  );
}
