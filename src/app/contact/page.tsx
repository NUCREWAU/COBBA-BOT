import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/marketing/legal-page";
import { redirectMarketingWhenComingSoon } from "@/lib/coming-soon";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Contact | Cobba Bot", description: "Phone, email and address for Cobba Bot." };

export default function ContactPage() {
  redirectMarketingWhenComingSoon();
  return (
    <LegalPage kicker="Contact" title="Talk to us.">
      <p><a href={site.phoneHref}>{site.phoneDisplay}</a></p>
      <p><a href={`mailto:${site.email}`}>{site.email}</a></p>
      <p>{site.street}, {site.locality} {site.region} {site.postcode}</p>
      <p><Link href="/book-demo">Book a demo</Link> if you want a time in the diary.</p>
    </LegalPage>
  );
}
