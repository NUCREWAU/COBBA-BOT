import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Terms | Cobba Bot", description: "The terms for using Cobba Bot." };

export default function TermsPage() {
  return (
    <LegalPage kicker="Terms" title="The short version.">
      <p>Cobba Bot is software for your team. You are responsible for the people you add and for the SMS and email you ask it to send. It does not make phone calls.</p>
      <p>Plans are Bronze, Silver and Gold, shown on the pricing page. A trial runs for 7 days. Cancel before it ends and the card is not charged.</p>
      <p>These terms are governed by the laws of Western Australia. Questions go to <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
    </LegalPage>
  );
}
