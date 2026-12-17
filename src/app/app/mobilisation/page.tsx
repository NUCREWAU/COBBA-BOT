import type { Metadata } from "next";
import Link from "next/link";
import { requireDesk } from "@/lib/auth/guard";
import { percentFromStatuses } from "@/lib/platform/progress";

export const metadata: Metadata = { title: "Mobilisations | Cobba Bot" };
export const instant = false;

type ListRow = {
  id: string;
  client_name: string;
  site_name: string;
  role_name: string;
  start_on: string | null;
  candidates: { full_name: string } | { full_name: string }[] | null;
  mobilisation_items: { status: string }[] | null;
};

function personName(value: ListRow["candidates"]) {
  if (Array.isArray(value)) return value[0]?.full_name ?? "Person";
  return value?.full_name ?? "Person";
}

export default async function MobilisationListPage() {
  const session = await requireDesk();
  const { data, error } = await session.supabase
    .from("mobilisations")
    .select("id, client_name, site_name, role_name, start_on, candidates(full_name), mobilisation_items(status)")
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as ListRow[];
  return (
    <section>
      <p className="sheet-kicker">Mobilisations</p>
      <h1 className="desk-title">Who is moving</h1>
      {error ? <p className="empty-state">The list could not be loaded.</p> : null}
      {!error && rows.length === 0 ? (
        <p className="empty-state">
          No one is in mobilisation yet.
          {session.profile.role === "candidate" ? null : (
            <>
              {" "}
              <Link href="/app/people">Add a person</Link> after you have a template.
            </>
          )}
        </p>
      ) : null}
      <div className="card-grid">
        {rows.map((row) => {
          const statuses = (row.mobilisation_items ?? []).map((item) => item.status);
          const percent = percentFromStatuses(statuses);
          return (
            <Link className="mobe-card" key={row.id} href={`/app/mobilisation/${row.id}`}>
              <strong>{personName(row.candidates)}</strong>
              <span>{row.client_name || "Client"} · {row.site_name || "Site"}</span>
              <span>{row.role_name || "Role"}</span>
              <span className="badge-ready">{percent}% MOBE PACK READY</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
