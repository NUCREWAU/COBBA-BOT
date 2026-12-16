import { Suspense } from "react";
import { connection } from "next/server";
import { Board } from "@/components/app/board";
import { loadLiveWorkspace } from "@/lib/data/live-board";
import { getSampleWorkspace } from "@/lib/sample/workspace";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function MobilisationPage() {
  return (
    <Suspense fallback={<p className="board">Loading mobilisations…</p>}>
      {isSupabaseConfigured() ? <LiveBoard /> : <SampleBoard />}
    </Suspense>
  );
}

async function SampleBoard() {
  await connection();
  const workspace = getSampleWorkspace();
  return <Board tenantName={workspace.tenant.name} candidates={workspace.candidates} />;
}

async function LiveBoard() {
  const workspace = await loadLiveWorkspace();
  return <Board tenantName={workspace.tenant.name} candidates={workspace.candidates} />;
}
