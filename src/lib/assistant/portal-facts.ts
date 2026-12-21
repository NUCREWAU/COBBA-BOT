import "server-only";

import { candidateName, fmtDate } from "@/lib/hire/format";
import { loadOnboard, payWorkerReady, readPortalState } from "@/lib/hire/portal-state";
import type { AssistantSection } from "./sections";

export type LivePortalFacts = {
  summary: string;
  needs: string;
  mobe: string;
  medical: string;
  pay: string;
};

function startLabel(value: string | null) {
  if (!value) return "start date to be confirmed";
  return `starts ${fmtDate(`${value}T00:00:00+08:00`)}`;
}

export async function livePortalFacts(section: AssistantSection, customerId?: string): Promise<LivePortalFacts> {
  const empty = { summary: "", needs: "", mobe: "", medical: "", pay: "" };
  if (!customerId || (section !== "onboard" && section !== "pay")) return empty;
  try {
    if (section === "onboard") {
      const loaded = await loadOnboard(customerId);
      const waiting = loaded.queue.map((person) => candidateName(person.candidate));
      const needs = loaded.mobilising.filter((person) => !person.ready);
      const ready = loaded.mobilising.filter((person) => person.ready);
      const medical = loaded.mobilising.filter((person) => person.medicalBooking);
      return {
        summary: [
          waiting.length ? `Waiting to deploy: ${waiting.join(", ")}.` : "No hires are waiting to deploy.",
          `${loaded.mobilising.length} ${loaded.mobilising.length === 1 ? "person is" : "people are"} mobilising.`,
          needs.length ? `${needs.length} still ${needs.length === 1 ? "has" : "have"} NO items.` : "Nobody mobilising has a NO item.",
          ready.length ? `${ready.length} ${ready.length === 1 ? "is" : "are"} ready to start.` : "Nobody is ready to start yet.",
        ].join(" "),
        needs: needs.length
          ? needs.map((person) => `${candidateName(person.candidate)} has ${person.red} NO ${person.red === 1 ? "item" : "items"}, ${startLabel(person.start_date)}`).join(". ") + "."
          : "Nobody on Mobilising has an outstanding NO item.",
        mobe: ready.length
          ? ready.map((person) => `${candidateName(person.candidate)} is ready${person.mobeSentAt ? " and the Mobe Pack has been sent" : ", and the Mobe Pack is ready to send"}`).join(". ") + "."
          : "No Mobe Pack is ready yet. Every checklist item needs to be YES or N/A first.",
        medical: medical.length
          ? medical.map((person) => {
              const booking = person.medicalBooking;
              if (!booking) return "";
              return booking.status === "confirmed"
                ? `${candidateName(person.candidate)} has a confirmed ${booking.providerName} booking`
                : `${candidateName(person.candidate)} has a ${booking.providerName} booking requested`;
            }).filter(Boolean).join(". ") + "."
          : "No medical bookings are recorded yet.",
        pay: "",
      };
    }
    const state = await readPortalState();
    const awaiting = state.offers.filter((offer) => offer.status === "awaiting");
    const ready = state.payWorkers.filter((worker) => payWorkerReady(worker));
    const waiting = state.payWorkers.filter((worker) => !payWorkerReady(worker));
    return {
      summary: [
        awaiting.length ? `${awaiting.length} ${awaiting.length === 1 ? "offer is" : "offers are"} waiting for approval.` : "No offers are waiting.",
        `${state.payWorkers.length} ${state.payWorkers.length === 1 ? "worker is" : "workers are"} on payroll.`,
        `${ready.length} ${ready.length === 1 ? "is" : "are"} Ready to start.`,
      ].join(" "),
      needs: "",
      mobe: "",
      medical: "",
      pay: [
        waiting.length
          ? waiting.map((worker) => {
              const missing = [
                worker.payrollReady ? "" : "Payroll ready",
                worker.super12Active ? "" : "12% Super conditions activated",
              ].filter(Boolean);
              return missing.length ? `${worker.name} still needs ${missing.join(" and ")}` : `${worker.name} still has payroll checklist items open`;
            }).join(". ") + "."
          : "Every payroll worker on the list is Ready to start.",
        ready.length ? `${ready.map((worker) => worker.name).join(", ")} ${ready.length === 1 ? "is" : "are"} Ready to start.` : "",
      ].filter(Boolean).join(" "),
    };
  } catch {
    return empty;
  }
}
