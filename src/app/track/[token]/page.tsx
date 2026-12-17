import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MobilisationForm } from "@/components/app/mobilisation-form";
import { recordEvent } from "@/lib/engine/events";
import { advanceMobilisation } from "@/lib/engine/run";
import { itemTakesFile } from "@/lib/engine/plan";
import { attachMasterChecklist, loadMaster } from "@/lib/forms/attach";
import { candidateSections, type LiveItem } from "@/lib/forms/compose";
import { fileKnownReferees } from "@/lib/forms/known";
import { parseFields } from "@/lib/forms/master";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your mobilisation form | Cobba Bot" };
export const instant = false;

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
  if (token.length < 20 || token.length > 80) notFound();
  const supabase = await createClient();
  const opened = await supabase.rpc("open_candidate_link", { p_token: token });
  const rows = (opened.data ?? []) as Row[];
  const admin = createAdminClient();
  let sections: ReturnType<typeof candidateSections> = [];
  let done: { id: string; title: string }[] = [];
  let total = rows.length;
  if (admin) {
    const mob = await admin.from("mobilisations").select("id, tenant_id, run_state, candidate_id").eq("access_token", token).maybeSingle();
    if (mob.data && mob.data.run_state !== "archived" && mob.data.run_state !== "draft") {
      await attachMasterChecklist(admin, mob.data.id, mob.data.tenant_id);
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
      const [items, referees, master] = await Promise.all([
        admin.from("mobilisation_items").select("id, title, status, kind, master_key, form_fields, requires_document").eq("mobilisation_id", mob.data.id).order("section_order").order("item_order"),
        admin.from("referees").select("id", { count: "exact", head: true }).eq("candidate_id", mob.data.candidate_id),
        loadMaster(admin, mob.data.tenant_id),
      ]);
      const live: LiveItem[] = (items.data ?? []).map((item) => ({
        id: item.id,
        title: item.title,
        status: item.status,
        kind: item.kind,
        masterKey: item.master_key,
        formFields: parseFields(item.form_fields),
        takesFile: itemTakesFile(item),
      }));
      sections = candidateSections({ master, items: live, refereeCount: referees.count ?? 0 });
      done = live.filter((item) => item.status === "done" && item.kind !== "pack").map((item) => ({ id: item.id, title: item.title }));
      total = live.filter((item) => item.kind !== "pack").length;
    }
  }
  if (!admin && rows.length > 0) {
    return (
      <main className="track">
        <p className="sheet-kicker">Cobba Bot</p>
        <h1>Your mobilisation form</h1>
        <p>{STORAGE_MESSAGE} The checklist is still here, and it can be saved once storage is connected.</p>
        <ul>
          {rows.map((row) => (
            <li key={row.item_id}><strong>{row.title}</strong><em>{row.section_label}</em></li>
          ))}
        </ul>
      </main>
    );
  }
  if (opened.error || (rows.length === 0 && sections.length === 0 && done.length === 0)) {
    return (
      <main className="track">
        <p className="sheet-kicker">Cobba Bot</p>
        <h1>This link is not active.</h1>
        <p>If the mobilisation is paused or archived, the form stays saved for the team.</p>
      </main>
    );
  }
  const finished = sections.length === 0;
  return (
    <main className="track">
      <p className="sheet-kicker">Cobba Bot</p>
      <h1>{finished ? "Your part is in." : "Your mobilisation form"}</h1>
      <p>{finished ? "Cobba Bot keeps going with anything still waiting, including referees." : "One form for this job. Photos of a front and back are cropped onto one page and filed in Sydney."}</p>
      <p className="form-note">{done.length} of {total} complete</p>
      {done.length > 0 ? (
        <ul>
          {done.map((item) => (
            <li key={item.id}><strong>{item.title}</strong><em>Done</em></li>
          ))}
        </ul>
      ) : null}
      {sections.length > 0 ? <MobilisationForm token={token} sections={sections} signedOn={perthDate()} /> : null}
    </main>
  );
}
