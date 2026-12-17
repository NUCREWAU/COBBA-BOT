import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SignEditor } from "@/components/app/sign-editor";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { parseSignFields, parseSignPages } from "@/lib/signing/types";

export const metadata: Metadata = { title: "E-sign template | Cobba Bot" };
export const instant = false;

export default async function DocumentEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-state">This page is for the team.</p>;
  const row = await session.supabase.from("sign_templates").select("id, name, category, page_count, page_dimensions, fields").eq("id", id).maybeSingle();
  if (!row.data) notFound();
  const template = row.data;
  const fields = parseSignFields(template.fields);
  const pages = parseSignPages(template.page_dimensions);
  const writer = canWriteSetup(session.profile.role);
  return (
    <section>
      <p><Link href="/app/setup/documents">E-sign templates</Link></p>
      <p className="sheet-kicker">{template.category}</p>
      <h1 className="desk-title">{template.name}</h1>
      <p className="form-note">{fields.length} field{fields.length === 1 ? "" : "s"} placed from the PDF. Remove any you do not need, then save.</p>
      {writer ? (
        <SignEditor
          id={template.id}
          name={template.name}
          countLabel={`${fields.length} auto-detected field${fields.length === 1 ? "" : "s"}`}
          pages={pages}
          initialFields={fields}
          pageSrc={(index) => `/api/sign-templates/${template.id}/page/${index}`}
        />
      ) : (
        <p className="form-note">You can view this template. An owner or admin can move the fields.</p>
      )}
    </section>
  );
}
