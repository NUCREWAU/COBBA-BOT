import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { ReferenceForm } from "@/components/reference/reference-form";
import { linkTokenOk } from "@/lib/http/short-code";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";
import "@/app/reference.css";

export const instant = false;

type Brand = {
  name: string;
  logoSrc: string | null;
  accent: string;
  phone: string;
  email: string;
  privacyUrl: string | null;
};

const FALLBACK: Brand = { name: "", logoSrc: null, accent: "#F26B1D", phone: "", email: "", privacyUrl: null };

function cleanAccent(value: unknown) {
  const accent = String(value ?? "").trim().toUpperCase();
  return /^#[0-9A-F]{6}$/.test(accent) ? accent : "#F26B1D";
}

function cleanPrivacy(value: unknown) {
  const url = String(value ?? "").trim();
  return /^https?:\/\//i.test(url) ? url : null;
}

async function brandFor(token: string): Promise<Brand> {
  const admin = createAdminClient();
  if (!admin || !linkTokenOk(token)) return FALLBACK;
  const request = await admin.from("reference_requests").select("tenant_id").eq("token", token).maybeSingle();
  if (!request.data) return FALLBACK;
  const tenant = await admin
    .from("tenants")
    .select("name, logo_path, accent, phone, pack_email")
    .eq("id", request.data.tenant_id)
    .maybeSingle();
  const privacy = await admin.from("tenants").select("privacy_url").eq("id", request.data.tenant_id).maybeSingle();
  const name = String(tenant.data?.name ?? "").trim();
  return {
    name,
    logoSrc: tenant.data?.logo_path ? `/api/reference/${token}/logo` : null,
    accent: cleanAccent(tenant.data?.accent),
    phone: String(tenant.data?.phone ?? "").trim(),
    email: String(tenant.data?.pack_email ?? "").trim(),
    privacyUrl: privacy.error ? null : cleanPrivacy(privacy.data?.privacy_url),
  };
}

function BrandBar({ brand }: { brand: Brand }) {
  const label = brand.name || "Reference check";
  return (
    <header className="ref-bar">
      {brand.logoSrc ? (
        // The logo is the tenant upload, served from this app.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={brand.logoSrc} alt={label} />
      ) : (
        <span>{label}</span>
      )}
    </header>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const brand = await brandFor(token);
  const title = brand.name ? `${brand.name} Reference Check` : "Reference Check";
  return {
    title,
    description: title,
    applicationName: brand.name || "Reference Check",
    icons: brand.logoSrc ? { icon: brand.logoSrc } : { icon: "/window.svg" },
    openGraph: { title, description: title, siteName: brand.name || "Reference Check", images: [] },
    twitter: { title, description: title, images: [] },
  };
}

export default async function ReferencePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const brand = await brandFor(token);
  const style = { "--ref-accent": brand.accent } as CSSProperties;
  if (!linkTokenOk(token)) {
    return (
      <main className="ref-page" style={style}>
        <BrandBar brand={brand} />
        <div className="ref-main">
          <h1>This link is not valid.</h1>
        </div>
      </main>
    );
  }
  const admin = createAdminClient();
  if (!admin) {
    return (
      <main className="ref-page" style={style}>
        <BrandBar brand={brand} />
        <div className="ref-main">
          <h1>{STORAGE_MESSAGE}</h1>
          <p className="ref-note">This reference stays here. It can be completed once storage is connected.</p>
        </div>
      </main>
    );
  }
  const request = await admin
    .from("reference_requests")
    .select("id, submitted_at, candidate_id, referee_id, mobilisation_id")
    .eq("token", token)
    .maybeSingle();
  if (!request.data) {
    return (
      <main className="ref-page" style={style}>
        <BrandBar brand={brand} />
        <div className="ref-main">
          <h1>This link is not valid.</h1>
        </div>
      </main>
    );
  }
  if (request.data.submitted_at || query.done === "1") {
    const contact = [brand.email, brand.phone].filter(Boolean).join(" · ");
    return (
      <main className="ref-page ref-thanks" style={style}>
        <BrandBar brand={brand} />
        <div className="ref-main">
          <h1>Thank you for your time and assistance.</h1>
          {contact ? <p>{contact}</p> : null}
        </div>
      </main>
    );
  }
  const [referee, person, mobilisation] = await Promise.all([
    admin.from("referees").select("first_name, surname, company, position_title, email, mobile").eq("id", request.data.referee_id).maybeSingle(),
    admin.from("candidates").select("full_name").eq("id", request.data.candidate_id).maybeSingle(),
    admin.from("mobilisations").select("role_name").eq("id", request.data.mobilisation_id).maybeSingle(),
  ]);
  const candidate = person.data?.full_name || "the candidate";
  const role = String(mobilisation.data?.role_name ?? "").trim();
  const team = brand.name ? `the ${brand.name} team` : "the team";
  const prefill = {
    fullName: referee.data ? `${referee.data.first_name} ${referee.data.surname}`.trim() : "",
    position: String(referee.data?.position_title ?? ""),
    company: String(referee.data?.company ?? ""),
    contactNumber: String(referee.data?.mobile ?? ""),
    email: String(referee.data?.email ?? ""),
  };
  return (
    <main className="ref-page" style={style}>
      <BrandBar brand={brand} />
      <div className="ref-main">
        <h1>{brand.name ? `${brand.name} Reference Check` : "Reference Check"}</h1>
        <p className="ref-card">
          {candidate}
          {role ? ` · ${role}` : ""}
        </p>
        <p className="ref-intro">
          Thank you for providing a reference. It takes about 5 minutes. Your answers are confidential and go straight to {team}.
        </p>
        {query.error ? <p className="ref-error">{query.error}</p> : null}
        <ReferenceForm token={token} prefill={prefill} privacyUrl={brand.privacyUrl} />
      </div>
    </main>
  );
}
