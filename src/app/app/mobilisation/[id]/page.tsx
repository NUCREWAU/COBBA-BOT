import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { CandidateDetail } from "@/components/app/detail";
import { loadLiveWorkspace } from "@/lib/data/live-board";
import { getSampleWorkspace } from "@/lib/sample/workspace";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function CandidatePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="detail">Loading candidate…</p>}>
      {isSupabaseConfigured() ? <LiveDetail params={params} /> : <SampleDetail params={params} />}
    </Suspense>
  );
}

async function SampleDetail({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const workspace = getSampleWorkspace();
  const candidate = workspace.candidates.find((row) => row.id === id);
  if (!candidate) notFound();
  return (
    <CandidateDetail
      candidate={candidate}
      references={workspace.references}
      mcForms={workspace.mcDriver}
      allRoleForms={workspace.allRole}
      packDestinationEmail={workspace.tenant.packDestinationEmail}
    />
  );
}

async function LiveDetail({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const workspace = await loadLiveWorkspace();
  const candidate = workspace.candidates.find((row) => row.id === id);
  if (!candidate) notFound();
  return (
    <CandidateDetail
      candidate={candidate}
      references={workspace.references}
      mcForms={workspace.mcDriver}
      allRoleForms={workspace.allRole}
      packDestinationEmail={workspace.tenant.packDestinationEmail || "the tenant pack inbox"}
    />
  );
}
