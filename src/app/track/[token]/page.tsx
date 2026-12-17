import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UploadForm } from "@/components/app/upload-form";
import { recordEvent } from "@/lib/engine/events";
import { advanceMobilisation } from "@/lib/engine/run";
import { itemTakesFile } from "@/lib/engine/plan";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your checklist | Cobba Bot" };
export const instant = false;

type Row = {
  item_id: string;
  title: string;
  section_label: string;
  kind: string;
  status: string;
  requires_document: boolean;
};

type FileRow = { document_id: string; item_id: string; file_name: string };

const LABEL: Record<string, string> = {
  queued: "Queued",
  in_progress: "In progress",
  sent: "Sent",
  viewed: "Viewed",
  done: "Done",
  needs_you: "Waiting on the team",
};

export default async function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (token.length < 20 || token.length > 80) notFound();
  const supabase = await createClient();
  const opened = await supabase.rpc("open_candidate_link", { p_token: token });
  const rows = (opened.data ?? []) as Row[];
  const admin = createAdminClient();
  let files: FileRow[] = [];
  if (admin) {
    const mob = await admin.from("mobilisations").select("id, tenant_id, run_state").eq("access_token", token).maybeSingle();
    if (mob.data?.run_state === "running") await advanceMobilisation(admin, mob.data.id);
    if (mob.data) {
      await recordEvent(admin, {
        tenantId: mob.data.tenant_id,
        mobilisationId: mob.data.id,
        kind: "viewed",
        detail: "Candidate opened the checklist.",
      });
      const stored = await admin.rpc("candidate_files", { p_token: token });
      files = (stored.data ?? []) as FileRow[];
    }
  }
  if (opened.error || rows.length === 0) {
    return (
      <main className="track">
        <p className="sheet-kicker">Cobba Bot</p>
        <h1>This link is not active.</h1>
        <p>If the mobilisation is paused or archived, the checklist stays saved for the team.</p>
      </main>
    );
  }
  return (
    <main className="track">
      <p className="sheet-kicker">Cobba Bot</p>
      <h1>Your checklist is open.</h1>
      <p>Send a photo or PDF on each item that asks for a file. Front and back can go together. Cobba Bot crops them onto one page.</p>
      <ul>
        {rows.map((row) => {
          const stored = files.find((file) => file.item_id === row.item_id);
          return (
            <li key={row.item_id}>
              <span>{row.section_label}</span>
              <strong>{row.title}</strong>
              <em>{LABEL[row.status] ?? "Queued"}</em>
              {stored ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="page-preview" src={`/api/track/${token}/file/${stored.document_id}?preview=1`} alt="" />
                  <a href={`/api/track/${token}/file/${stored.document_id}`}>{stored.file_name}</a>
                </>
              ) : null}
              {itemTakesFile(row) && row.status !== "done" ? (
                <UploadForm itemId={row.item_id} endpoint={`/api/track/${token}`} label="Photo, scan or PDF" />
              ) : null}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
