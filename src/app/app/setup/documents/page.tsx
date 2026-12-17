import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/app/action-form";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { uploadSignTemplate } from "@/lib/signing/actions";
import { SIGN_CATEGORIES } from "@/lib/signing/types";

export const metadata: Metadata = { title: "E-sign templates | Cobba Bot" };
export const instant = false;

export default async function DocumentsPage() {
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-state">This page is for the team.</p>;
  const writer = canWriteSetup(session.profile.role);
  const rows = await session.supabase.from("sign_templates").select("id, name, category, page_count, fields, updated_at").order("updated_at", { ascending: false });
  return (
    <section>
      <p><Link href="/app/setup">Setup</Link></p>
      <p className="sheet-kicker">Setup</p>
      <h1 className="desk-title">E-sign templates</h1>
      <p className="form-note">Upload a contract, letter of offer, site form or declaration. Cobba Bot places the fields, and you can reuse the PDF on any checklist.</p>
      {(rows.data ?? []).length === 0 ? <p className="empty-state">No PDF templates yet.</p> : null}
      <ul className="data-list">
        {(rows.data ?? []).map((row) => (
          <li key={row.id}>
            <Link href={`/app/setup/documents/${row.id}`}>{row.name}</Link>
            <span>{row.category} · {row.page_count} pages · {Array.isArray(row.fields) ? row.fields.length : 0} fields</span>
          </li>
        ))}
      </ul>
      {writer ? (
        <ActionForm action={uploadSignTemplate} submit="Upload PDF">
          <label htmlFor="doc-name">Document name</label>
          <input id="doc-name" name="name" required maxLength={160} placeholder="Employment contract" />
          <label htmlFor="doc-category">Category</label>
          <select id="doc-category" name="category" defaultValue="Employment Contract">
            {SIGN_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
          </select>
          <label htmlFor="doc-file">PDF</label>
          <input id="doc-file" name="file" type="file" accept="application/pdf" required />
        </ActionForm>
      ) : null}
    </section>
  );
}
