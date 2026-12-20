import type { Metadata } from "next";
import { MobilisationForm } from "@/components/app/mobilisation-form";
import { PortalHero } from "@/components/app/portal-hero";
import { SignPad } from "@/components/app/sign-pad";
import { recordEvent } from "@/lib/engine/events";
import { advanceMobilisation } from "@/lib/engine/run";
import { itemTakesFile } from "@/lib/engine/plan";
import { loadMaster } from "@/lib/forms/attach";
import { candidateSections, type LiveItem } from "@/lib/forms/compose";
import { fileKnownReferees } from "@/lib/forms/known";
import { parseFields } from "@/lib/forms/master";
import { parseSignFields, parseSignPages, type SignField } from "@/lib/signing/types";
import { linkTokenOk } from "@/lib/http/short-code";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

async function brandFor(token: string) {
  const admin = createAdminClient();
  if (!admin || !linkTokenOk(token)) return { name: "", logoSrc: null as string | null, phone: "", email: "", address: "" };
  const mob = await admin.from("mobilisations").select("tenant_id").eq("access_token", token).maybeSingle();
  if (!mob.data) return { name: "", logoSrc: null, phone: "", email: "", address: "" };
  const tenant = await admin.from("tenants").select("name, logo_path, phone, pack_email, business_address, street_address, locality").eq("id", mob.data.tenant_id).maybeSingle();
  const name = String(tenant.data?.name ?? "").trim();
  const address = [tenant.data?.street_address || tenant.data?.business_address, tenant.data?.locality].map((part) => String(part ?? "").trim()).filter(Boolean).join(", ");
  return {
    name,
    logoSrc: tenant.data?.logo_path ? `/api/track/${token}/logo` : null,
    phone: String(tenant.data?.phone ?? "").trim(),
    email: String(tenant.data?.pack_email ?? "").trim(),
    address,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const brand = await brandFor(token);
  const title = brand.name ? `Onboarding | ${brand.name}` : "Onboarding";
  const description = brand.name || "Onboarding";
  return {
    title,
    description,
    applicationName: brand.name || "Onboarding",
    icons: brand.logoSrc ? { icon: brand.logoSrc } : { icon: "/window.svg" },
    openGraph: { title, description, siteName: brand.name || "Onboarding", images: [] },
    twitter: { title, description, images: [] },
  };
}

type Row = {
  item_id: string;
  title: string;
  section_label: string;
  kind: string;
  status: string;
  requires_document: boolean;
};

function perthDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(new Date());
}

export default async function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!linkTokenOk(token)) {
    return (
      <main className="track">
        <h1>This link is not active.</h1>
        <p>Open the link from your message.</p>
      </main>
    );
  }
  const supabase = await createClient();
  const opened = await supabase.rpc("open_candidate_link", { p_token: token });
  const rows = (opened.data ?? []) as Row[];
  const admin = createAdminClient();
  let sections: ReturnType<typeof candidateSections> = [];
  let done: { id: string; title: string }[] = [];
  let total = rows.length;
  let signDocuments: {
    itemId: string;
    title: string;
    pages: { width: number; height: number }[];
    fields: SignField[];
    known: Record<string, string>;
  }[] = [];
  let waitingOnSignature = false;
  let logoSrc: string | null = null;
  let company = "";
  let contact = "";
  let job = "";
  let formTitles: string[] = [];
  if (admin) {
    const mob = await admin.from("mobilisations").select("id, tenant_id, run_state, candidate_id").eq("access_token", token).maybeSingle();
    if (mob.data) {
      const tenant = await admin.from("tenants").select("name, logo_path, phone, pack_email, business_address, street_address, locality").eq("id", mob.data.tenant_id).maybeSingle();
      company = String(tenant.data?.name ?? "").trim();
      logoSrc = tenant.data?.logo_path ? `/api/track/${token}/logo` : null;
      contact = [
        String(tenant.data?.phone ?? "").trim(),
        String(tenant.data?.pack_email ?? "").trim(),
        [tenant.data?.street_address || tenant.data?.business_address, tenant.data?.locality].map((part) => String(part ?? "").trim()).filter(Boolean).join(", "),
      ].filter(Boolean).join(" · ");
    }
    if (mob.data && mob.data.run_state !== "archived" && mob.data.run_state !== "draft") {
      try {
        await fileKnownReferees(admin, mob.data.id);
      } catch {
        // The form still asks for referees when they are not on file.
      }
      if (mob.data.run_state === "running") await advanceMobilisation(admin, mob.data.id);
      await recordEvent(admin, {
        tenantId: mob.data.tenant_id,
        mobilisationId: mob.data.id,
        kind: "viewed",
        detail: "Candidate opened the checklist.",
      });
      const [items, referees, master, person] = await Promise.all([
        admin.from("mobilisation_items").select("id, title, status, kind, master_key, form_fields, requires_document, stage, sign_template_id, section_order, section_label, item_order, enabled").eq("mobilisation_id", mob.data.id).order("stage").order("section_order").order("item_order"),
        admin.from("referees").select("id", { count: "exact", head: true }).eq("candidate_id", mob.data.candidate_id),
        loadMaster(admin, mob.data.tenant_id),
        admin.from("candidates").select("full_name, email, phone").eq("id", mob.data.candidate_id).maybeSingle(),
      ]);
      const liveRows = (items.data ?? []).filter((item) => item.enabled !== false);
      const stage = liveRows.filter((item) => item.kind !== "pack" && item.status !== "done" && item.status !== "na").map((item) => Number(item.stage ?? 2)).sort((a, b) => a - b)[0] ?? null;
      const signIds = liveRows.filter((item) => item.sign_template_id && item.status !== "done" && item.status !== "na" && (stage === null || Number(item.stage ?? 2) === stage)).map((item) => item.sign_template_id as string);
      const templates = signIds.length
        ? await admin.from("sign_templates").select("id, page_dimensions, fields").in("id", signIds)
        : { data: [] };
      const today = perthDate();
      const known = {
        full_name: person.data?.full_name ?? "",
        email: person.data?.email ?? "",
        mobile: person.data?.phone ?? "",
        role: "",
        site: "",
        client: "",
        start_date: "",
        today,
        dob: "",
        address: "",
      };
      const mobNames = await admin.from("mobilisations").select("role_name, site_name, client_name, start_on").eq("id", mob.data.id).maybeSingle();
      known.role = mobNames.data?.role_name ?? "";
      known.site = mobNames.data?.site_name ?? "";
      known.client = mobNames.data?.client_name ?? "";
      known.start_date = mobNames.data?.start_on ?? "";
      job = [known.client, known.site, known.role].filter(Boolean).join(" · ");
      const byTemplate = new Map((templates.data ?? []).map((row) => [row.id, row]));
      signDocuments = liveRows.flatMap((item) => {
        if (!item.sign_template_id || item.status === "done" || item.status === "na" || (stage !== null && Number(item.stage ?? 2) !== stage)) return [];
        const template = byTemplate.get(item.sign_template_id);
        if (!template) return [];
        return [{ itemId: item.id, title: item.title, pages: parseSignPages(template.page_dimensions), fields: parseSignFields(template.fields), known }];
      });
      waitingOnSignature = signDocuments.length > 0 && stage !== null && liveRows.some((item) => item.sign_template_id && Number(item.stage ?? 2) === stage && item.status !== "done" && item.status !== "na");
      const live: LiveItem[] = liveRows
        .filter((item) => !waitingOnSignature || Number(item.stage ?? 2) === stage)
        .filter((item) => !item.sign_template_id)
        .map((item) => ({
          id: item.id,
          title: item.title,
          status: item.status,
          kind: item.kind,
          masterKey: item.master_key,
          formFields: parseFields(item.form_fields),
          takesFile: itemTakesFile(item),
          sectionOrder: Number(item.section_order ?? 0),
          itemOrder: Number(item.item_order ?? 0),
          sectionLabel: String(item.section_label ?? ""),
        }));
      formTitles = liveRows
        .filter((item) => item.sign_template_id && item.kind !== "pack")
        .map((item) => item.title);
      sections = waitingOnSignature ? [] : candidateSections({ master, items: live, refereeCount: referees.count ?? 0 });
      done = liveRows.filter((item) => (item.status === "done" || item.status === "na") && item.kind !== "pack").map((item) => ({ id: item.id, title: item.status === "na" ? `${item.title} · N/A` : item.title }));
      total = liveRows.filter((item) => item.kind !== "pack").length;
    }
  }
  if (!admin && rows.length > 0) {
    return (
      <main className="track">
        <PortalHero logoSrc={logoSrc} name={company} />
        {contact ? <p className="track-job">{contact}</p> : null}
        <h2>Your onboarding form</h2>
        <p>{STORAGE_MESSAGE} The checklist is still here, and it can be saved once storage is connected.</p>
        <ul>
          {rows.map((row) => (
            <li key={row.item_id}><strong>{row.title}</strong><em>{row.section_label}</em></li>
          ))}
        </ul>
      </main>
    );
  }
  if (rows.length === 0 && sections.length === 0 && done.length === 0 && signDocuments.length === 0) {
    return (
      <main className="track">
        {company || logoSrc ? <PortalHero logoSrc={logoSrc} name={company} /> : null}
        {contact ? <p className="track-job">{contact}</p> : null}
        <h1>This link is not active.</h1>
        <p>If the onboarding is paused or archived, the form stays saved for the team.</p>
      </main>
    );
  }
  const signing = signDocuments.length > 0;
  const finished = !signing && sections.length === 0;
  return (
    <main className="track">
      <PortalHero logoSrc={logoSrc} name={company} />
      {contact ? <p className="track-job">{contact}</p> : null}
      {job ? <p className="track-job">{job}</p> : null}
      <h2>{signing ? "Review and sign" : finished ? "Your part is in." : "Your onboarding form"}</h2>
      {formTitles.length > 0 ? (
        <ul className="track-forms">
          {formTitles.map((title) => (
            <li key={title}>{title}</li>
          ))}
        </ul>
      ) : null}
      <p>{signing ? "Sign here. The rest of the checklist opens once this stage is signed." : finished ? "Anything still waiting, including referees, keeps going from here." : "One form for this job. Photos of a front and back are cropped onto one page and filed in Sydney."}</p>
      <p className="form-note">{done.length} of {total} complete</p>
      {done.length > 0 ? (
        <ul>
          {done.map((item) => (
            <li key={item.id}><strong>{item.title}</strong><em>Done</em></li>
          ))}
        </ul>
      ) : null}
      {signing ? <SignPad token={token} documents={signDocuments} /> : null}
      {sections.length > 0 ? <MobilisationForm token={token} sections={sections} signedOn={perthDate()} /> : null}
    </main>
  );
}
