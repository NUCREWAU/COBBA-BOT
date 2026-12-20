import type { Metadata } from "next";
import { CompanySetup } from "@/components/portal/company-setup";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { loadPortalBrand } from "@/lib/portal/load";

export const metadata: Metadata = { title: "Company settings" };
export const instant = false;

export default async function BusinessSetupPage() {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-copy">This page is for the team.</p>;
  const brand = await loadPortalBrand(session.supabase, session.profile.tenant_id);
  const templates = await session.supabase.from("templates").select("id", { count: "exact", head: true });
  return (
    <CompanySetup
      writer={canWriteSetup(session.profile.role)}
      templates={templates.count ?? 0}
      initial={{
        name: brand.name === "Your company" ? "" : brand.name,
        trading: brand.tradingName,
        abn: brand.abn,
        acn: brand.acn,
        phone: brand.phone,
        street: brand.street,
        locality: brand.locality,
        accent: brand.accent,
        sender: brand.sender,
        emails: brand.emails,
        ccSite: brand.ccSite,
        ccMe: brand.ccMe,
        logo: brand.logo,
        domainRoot: brand.customDomain.replace(/^onboarding\./, ""),
        customDomain: brand.customDomain,
        domainVerifiedAt: brand.domainVerifiedAt,
      }}
    />
  );
}
