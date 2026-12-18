import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/app/action-form";
import { TemplateSwitcher } from "@/components/app/template-switcher";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { tenantLogo } from "@/lib/brand/logo";
import { DEFAULT_NAME_PATTERN } from "@/lib/engine/name";
import { saveClient, saveDocumentPattern, saveRole, saveSite, saveTemplate, saveTenantLogo } from "@/lib/platform/actions";

export const metadata: Metadata = { title: "Template Builder | Cobba Bot" };
export const instant = false;

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const query = await searchParams;
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-state">This page is for the team.</p>;
  const writer = canWriteSetup(session.profile.role);
  const clients = await session.supabase.from("clients").select("id, name").order("name");
  const sites = await session.supabase.from("sites").select("id, name, client_id").order("name");
  const roles = await session.supabase.from("roles").select("id, name").order("name");
  const templates = await session.supabase.from("templates").select("id, name").order("created_at", { ascending: false });
  const tenant = await session.supabase.from("tenants").select("document_name_pattern").eq("id", session.profile.tenant_id).maybeSingle();
  const pattern = tenant.data?.document_name_pattern || DEFAULT_NAME_PATTERN;
  const logo = await tenantLogo(session.supabase, session.profile.tenant_id);
  return (
    <section>
      <p className="sheet-kicker">Stage 2 — Template Builder</p>
      <h1 className="desk-title">Template Library</h1>
      <p className="form-note">Create a Client, Site and Role checklist, upload documents and forms, switch items and section automation on or off, then Save into the permanent Template Library. <Link href="/app/setup/business">Business Setup</Link> stays editable here anytime.</p>
      <TemplateSwitcher templates={(templates.data ?? []).map((row) => ({ id: row.id, name: row.name }))} />
      {query.saved === "template" ? <p className="form-note">Saved. This template is stored and can be selected on Add Employee.</p> : null}
      {writer ? null : <p className="form-note">You can view the setup. An owner or admin can change it.</p>}
      <div className="desk-grid">
        <div>
          <h2>Brand</h2>
          <p className="form-note">Upload the company logo. It sits top-left on the onboarding portal. PNG, JPG or WebP, under 1.5 MB.</p>
          {logo.path ? (
            // The saved logo is served from this workspace.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="brand-preview" src="/api/brand/logo" alt={logo.name || "Company logo"} />
          ) : (
            <p className="empty-state">No logo uploaded yet. The portal shows the company name until one is saved.</p>
          )}
          {writer ? (
            <ActionForm action={saveTenantLogo} submit="Save logo">
              <label htmlFor="logo">Logo</label>
              <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" required />
            </ActionForm>
          ) : null}
        </div>
        <div>
          <h2>Clients</h2>
          {(clients.data ?? []).length === 0 ? <p className="empty-state">No clients yet.</p> : null}
          <ul className="data-list">{(clients.data ?? []).map((row) => <li key={row.id}>{row.name}</li>)}</ul>
          {writer ? (
            <ActionForm action={saveClient} submit="Add client">
              <label htmlFor="client-name">Client name</label>
              <input id="client-name" name="name" required maxLength={160} placeholder="Client name" />
            </ActionForm>
          ) : null}
        </div>
        <div>
          <h2>Sites</h2>
          {(sites.data ?? []).length === 0 ? <p className="empty-state">No sites yet.</p> : null}
          <ul className="data-list">{(sites.data ?? []).map((row) => <li key={row.id}>{row.name}</li>)}</ul>
          {writer ? (
            <ActionForm action={saveSite} submit="Add site">
              <label htmlFor="site-client">Client</label>
              <select id="site-client" name="clientId" required defaultValue="">
                <option value="" disabled>Choose a client</option>
                {(clients.data ?? []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
              <label htmlFor="site-name">Site name</label>
              <input id="site-name" name="name" required maxLength={160} placeholder="Site name" />
            </ActionForm>
          ) : null}
        </div>
        <div>
          <h2>Job roles</h2>
          {(roles.data ?? []).length === 0 ? <p className="empty-state">No job roles yet.</p> : null}
          <ul className="data-list">{(roles.data ?? []).map((row) => <li key={row.id}>{row.name}</li>)}</ul>
          {writer ? (
            <ActionForm action={saveRole} submit="Add job role">
              <label htmlFor="role-name">Job role</label>
              <input id="role-name" name="name" required maxLength={160} placeholder="Job role" />
            </ActionForm>
          ) : null}
        </div>
        <div>
          <h2>Saved templates</h2>
          {(templates.data ?? []).length === 0 ? <p className="empty-state">No templates yet.</p> : null}
          <ul className="data-list">
            {(templates.data ?? []).map((row) => (
              <li key={row.id}><Link href={`/app/setup/${row.id}`}>{row.name}</Link></li>
            ))}
          </ul>
          {writer ? (
            <ActionForm action={saveTemplate} submit="Save">
              <label htmlFor="template-name">Template name</label>
              <input id="template-name" name="name" required maxLength={160} placeholder="Template name" />
              <label htmlFor="template-client">Client</label>
              <select id="template-client" name="clientId" required defaultValue="">
                <option value="" disabled>Choose a client</option>
                {(clients.data ?? []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
              <label htmlFor="template-site">Site</label>
              <select id="template-site" name="siteId" required defaultValue="">
                <option value="" disabled>Choose a site</option>
                {(sites.data ?? []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
              <label htmlFor="template-role">Job role</label>
              <select id="template-role" name="roleId" required defaultValue="">
                <option value="" disabled>Choose a job role</option>
                {(roles.data ?? []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select>
            </ActionForm>
          ) : null}
        </div>
        <div>
          <h2>General form</h2>
          <p className="form-note">One master form covers the general hire requirements for every client. Site-specific questions stay on each template.</p>
          <p><Link href="/app/setup/master">Edit the general onboarding form</Link></p>
        </div>
        <div>
          <h2>E-sign templates</h2>
          <p className="form-note">Contracts, letters of offer, site forms and declarations. Fields are placed from the PDF, then reused on any checklist.</p>
          <p><Link href="/app/setup/documents">Open e-sign templates</Link></p>
        </div>
        <div>
          <h2>Two-factor</h2>
          <p className="form-note">Optional. Email and password open the workspace. Add an authenticator here if you want a second step on this account.</p>
          <p><Link href="/app/mfa">Set up two-factor</Link></p>
        </div>
        <div>
          <h2>Document names</h2>
          <p className="form-note">Every upload is renamed with this pattern. Tokens: {"{SURNAME}"} {"{First}"} {"{Document}"} {"{Class}"}.</p>
          <p className="form-note">A licence title picks up the class it can read, for example Drivers Licence (MC).</p>
          {writer ? (
            <ActionForm action={saveDocumentPattern} submit="Save pattern">
              <label htmlFor="pattern">Pattern</label>
              <input id="pattern" name="pattern" required maxLength={180} defaultValue={pattern} />
            </ActionForm>
          ) : (
            <p>{pattern}</p>
          )}
        </div>
      </div>
    </section>
  );
}
