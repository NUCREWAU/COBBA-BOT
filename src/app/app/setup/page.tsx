import type { Metadata } from "next";
import { TemplateStudio } from "@/components/portal/template-studio";
import { canWriteSetup, requireDesk } from "@/lib/auth/guard";
import { loadTemplateLibrary } from "@/lib/portal/library";

export const metadata: Metadata = { title: "Templates" };
export const instant = false;

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const query = await searchParams;
  const session = await requireDesk();
  if (session.profile.role === "candidate") return <p className="empty-copy">This page is for the team.</p>;
  const library = await loadTemplateLibrary(session.supabase);
  return (
    <TemplateStudio
      templates={library.templates}
      currentId=""
      clients={library.clients}
      sites={library.sites}
      roles={library.roles}
      pdfs={library.pdfs}
      writer={canWriteSetup(session.profile.role)}
      creating={query.new === "1" || library.templates.length === 0}
    />
  );
}
