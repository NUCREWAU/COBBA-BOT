"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { motion } from "motion/react";
import { formatDate, initials, percentLabel } from "@/lib/format";
import type { SampleCandidate } from "@/lib/sample/workspace";

export function Board({
  tenantName,
  candidates,
}: {
  tenantName: string;
  candidates: SampleCandidate[];
}) {
  const [query, setQuery] = useState("");
  const [client, setClient] = useState("All");
  const [status, setStatus] = useState("All");
  const [consultant, setConsultant] = useState("All");

  const clients = useMemo(() => unique(candidates.map((row) => row.client)), [candidates]);
  const consultants = useMemo(() => unique(candidates.map((row) => row.consultant)), [candidates]);
  const visible = candidates.filter((row) => {
    const haystack = `${row.fullName} ${row.client} ${row.site} ${row.position} ${row.consultant}`.toLowerCase();
    if (query && !haystack.includes(query.trim().toLowerCase())) return false;
    if (client !== "All" && row.client !== client) return false;
    if (status === "READY" && !row.score.ready) return false;
    if (status === "NOT READY" && row.score.ready) return false;
    if (status === "ON HOLD" && row.mobeStatus !== "ON HOLD") return false;
    if (status === "Active" && row.mobeStatus !== "Active") return false;
    if (consultant !== "All" && row.consultant !== consultant) return false;
    return true;
  });

  return (
    <section className="board">
      <p className="cb-kicker" style={{ fontSize: 12, marginBottom: 8 }}>Mobilisation</p>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
        <h1 style={{ margin: 0, fontFamily: "var(--font-space), Space Grotesk, sans-serif", fontSize: "clamp(36px, 5vw, 56px)", fontWeight: 400, letterSpacing: "-0.04em" }}>
          Every mobe, <span className="accent">live</span>
        </h1>
        <p style={{ margin: 0, color: "rgba(255,255,255,.66)" }}>{tenantName} · {visible.length} of {candidates.length}</p>
      </div>
      <div className="filters">
        <label style={{ position: "relative", display: "block" }}>
          <Search size={16} aria-hidden="true" style={{ position: "absolute", left: 14, top: 14, color: "#FFB68A" }} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, client, site" aria-label="Search candidates" style={{ paddingLeft: 38 }} />
        </label>
        <select value={client} onChange={(event) => setClient(event.target.value)} aria-label="Client">
          <option>All</option>
          {clients.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Mobe status">
          <option value="All">All statuses</option>
          <option>Active</option>
          <option>ON HOLD</option>
          <option>READY</option>
          <option>NOT READY</option>
        </select>
        <select value={consultant} onChange={(event) => setConsultant(event.target.value)} aria-label="Consultant">
          <option>All</option>
          {consultants.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      {visible.length === 0 ? (
        <p style={{ color: "rgba(255,255,255,.66)" }}>No mobilisations match those filters.</p>
      ) : (
        <div className="card-grid">
          {visible.map((row, index) => (
            <motion.div key={row.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.03 }}>
            <Link href={`/app/mobilisation/${row.id}`} className="mobe-card">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <span className="initials" aria-hidden="true">{initials(row.fullName)}</span>
                <span className={row.score.redCount > 0 ? "red-count" : "red-count zero"}>{row.score.redCount} NO</span>
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>{row.fullName}</h2>
                <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,.7)", fontSize: 14 }}>
                  {row.client} · {row.site || "Site not set"}
                </p>
                <p style={{ margin: "4px 0 0", color: "rgba(255,255,255,.7)", fontSize: 14 }}>{row.position}</p>
              </div>
              <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <span className={row.score.ready ? "badge-ready" : "badge-not"}>{row.score.readyLabel}</span>
                  {row.mobeStatus === "ON HOLD" ? <span className="badge-hold">ON HOLD</span> : null}
                </div>
                <b>{percentLabel(row.score.pctComplete)}</b>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "rgba(255,255,255,.6)" }}>
                Starts {formatDate(row.startDate)} · {row.consultant}
              </p>
              <div className="cb-bar" aria-hidden="true">
                <span style={{ width: percentLabel(row.score.pctComplete) }} />
              </div>
            </Link>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}
