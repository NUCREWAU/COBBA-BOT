import type { Metadata } from "next";
import { STORAGE_MESSAGE, createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Reference | Cobba Bot" };
export const instant = false;

export default async function ReferencePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  if (token.length < 20 || token.length > 80) {
    return (
      <main className="track">
        <p className="sheet-kicker">Cobba Bot</p>
        <h1>This link is not valid.</h1>
      </main>
    );
  }
  const admin = createAdminClient();
  if (!admin) {
    return (
      <main className="track">
        <p className="sheet-kicker">Cobba Bot</p>
        <h1>{STORAGE_MESSAGE}</h1>
        <p>This reference stays here. It can be completed once storage is connected.</p>
      </main>
    );
  }
  const request = await admin
    .from("reference_requests")
    .select("id, submitted_at, candidate_id, referee_id, mobilisation_id")
    .eq("token", token)
    .maybeSingle();
  if (!request.data) {
    return (
      <main className="track">
        <p className="sheet-kicker">Cobba Bot</p>
        <h1>This link is not valid.</h1>
      </main>
    );
  }
  if (request.data.submitted_at || query.done === "1") {
    return (
      <main className="track">
        <p className="sheet-kicker">Cobba Bot</p>
        <h1>Thank you.</h1>
        <p>This reference is in. The link is finished.</p>
      </main>
    );
  }
  const [referee, person] = await Promise.all([
    admin.from("referees").select("first_name, surname, company, position_title").eq("id", request.data.referee_id).maybeSingle(),
    admin.from("candidates").select("full_name").eq("id", request.data.candidate_id).maybeSingle(),
  ]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Perth" }).format(new Date());
  return (
    <main className="track">
      <p className="sheet-kicker">Cobba Bot</p>
      <h1>Reference</h1>
      <p>
        {person.data?.full_name || "A candidate"} listed {referee.data ? `${referee.data.first_name} ${referee.data.surname}` : "you"}
        {referee.data ? `, ${referee.data.position_title} at ${referee.data.company}` : ""}.
      </p>
      {query.error ? <p className="form-note">{query.error}</p> : null}
      <form className="desk-form" action={`/api/reference/${token}`} method="post">
        <label htmlFor="relationship">How do you know them?</label>
        <input id="relationship" name="relationship" required maxLength={160} placeholder="Supervisor, colleague" />
        <label htmlFor="started">Worked together from</label>
        <input id="started" name="started" maxLength={40} placeholder="Month and year" />
        <label htmlFor="ended">Until</label>
        <input id="ended" name="ended" maxLength={40} placeholder="Month and year, or current" />
        <label htmlFor="duties">Role and duties</label>
        <textarea id="duties" name="duties" maxLength={1000} rows={3} />
        <label htmlFor="performance">Performance</label>
        <textarea id="performance" name="performance" maxLength={1000} rows={3} />
        <label htmlFor="safety">Safety</label>
        <textarea id="safety" name="safety" maxLength={1000} rows={3} />
        <label htmlFor="reliability">Reliability</label>
        <textarea id="reliability" name="reliability" maxLength={1000} rows={3} />
        <label htmlFor="reemploy">Would you re-employ them?</label>
        <select id="reemploy" name="reemploy" required defaultValue="Yes">
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
        <label htmlFor="comments">Comments</label>
        <textarea id="comments" name="comments" maxLength={1000} rows={3} />
        <label htmlFor="signature">Your name</label>
        <input id="signature" name="signature" required maxLength={120} defaultValue={referee.data ? `${referee.data.first_name} ${referee.data.surname}` : ""} />
        <label htmlFor="signedOn">Date</label>
        <input id="signedOn" name="signedOn" required maxLength={20} defaultValue={today} />
        <button className="desk-button" type="submit">Submit reference</button>
      </form>
    </main>
  );
}
