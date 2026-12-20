import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/legal-page";
import { redirectMarketingWhenComingSoon } from "@/lib/coming-soon";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "About | Cobba Bot", description: "Cobba Bot mobilises new hires from Perth, with data hosted in Sydney." };

export default function AboutPage() {
  redirectMarketingWhenComingSoon();
  return (
    <LegalPage kicker="About" title="Mobilisation, end to end.">
      <p>Cobba Bot is for businesses who want to run their onboarding on full autopilot. It chases, checks and files the documents a new hire needs, then builds the Mobe Pack — 24/7, 365 days of the year. It never sleeps. Built in Perth, with the data hosted in Sydney.</p>
      <p>It talks to candidates and referees by SMS and email, in your company name.</p>
      <p>ABN {site.abn}. {site.street}, {site.locality} {site.region} {site.postcode}. <a href={site.phoneHref}>{site.phoneDisplay}</a>.</p>
    </LegalPage>
  );
}
