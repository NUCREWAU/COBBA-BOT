import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your checklist | Cobba Bot" };
export const instant = false;

type Row = {
  item_id: string;
  title: string;
  section_label: string;
  status: string;
  requires_document: boolean;
};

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
      <p>Cobba Bot marked this as viewed. Send any files from the sign-in link in your email when you are asked for a document.</p>
      <ul>
        {rows.map((row) => (
          <li key={row.item_id}>
            <span>{row.section_label}</span>
            <strong>{row.title}</strong>
            <em>{LABEL[row.status] ?? "Queued"}</em>
          </li>
        ))}
      </ul>
    </main>
  );
}
