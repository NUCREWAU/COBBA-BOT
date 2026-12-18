import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SignEditor } from "@/components/app/sign-editor";
import { TemplateStudio } from "@/components/portal/template-studio";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { loadTemplateLibrary } from "@/lib/portal/library";
import { loadPortalBrand } from "@/lib/portal/load";
import { parseSignFields, parseSignPages } from "@/lib/signing/types";

export const metadata: Metadata = { title: "Template" };
export const instant = false;

export default async function TemplatePage({
  params,
  searchParams,
}: {
  params: Promise<{ templateId: string }>;
  searchParams: Promise<{ sign?: string }>;
}) {
  const { templateId } = await params;
  const query = await searchParams;
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-copy">This page is for the team.</p>;
  const library = await loadTemplateLibrary(session.supabase);
  const brand = await loadPortalBrand(session.supabase, session.profile.tenant_id);
  if (!library.templates.some((item) => item.id === templateId)) notFound();
  const writer = canWriteSetup(session.profile.role);
  const editing = query.sign
    ? await session.supabase.from("sign_templates").select("id, name, page_dimensions, fields").eq("id", query.sign).maybeSingle()
    : { data: null };
  const editor = editing.data && writer ? (
    <SignEditor
      id={editing.data.id}
      templateId={templateId}
      name={editing.data.name}
      countLabel={`${parseSignFields(editing.data.fields).length} fields on ${editing.data.name}.`}
      pages={parseSignPages(editing.data.page_dimensions)}
      initialFields={parseSignFields(editing.data.fields)}
      pageSrc={(index) => `/api/sign-templates/${editing.data?.id}/page/${index}`}
    />
  ) : null;
  return (
    <TemplateStudio
      templates={library.templates}
      currentId={templateId}
      clients={library.clients}
      sites={library.sites}
      roles={library.roles}
      pdfs={library.pdfs}
      writer={writer}
      creating={false}
      editor={editor}
      name={brand.name}
      logo={brand.logo}
      user={session.profile.full_name || "You"}
    />
  );
}
