import "server-only";

import { getCustomer, getSites, getVacancies } from "@/lib/hire/data";
import { candidateName, fmtDate } from "@/lib/hire/format";
import { templateItems } from "@/lib/hire/onboard-catalog";
import { isPlanTier, PLAN_TIERS, SMS_ALLOWANCES } from "@/lib/hire/plans";
import { loadOnboard, payWorkerReady, readPortalState } from "@/lib/hire/portal-state";
import { isAccountApproved, isSetupFilled, setupDoneCount } from "@/lib/hire/setup";
import { plainStatus } from "@/lib/hire/plain-status";
import type { AssistantSection } from "./sections";

export type LivePortalFacts = {
  summary: string;
  needs: string;
  mobe: string;
  medical: string;
  pay: string;
  tenant: string;
};

function startLabel(value: string | null) {
  if (!value) return "start date to be confirmed";
  return `starts ${fmtDate(`${value}T00:00:00+08:00`)}`;
}

function smsAllowance(planTier: string | null | undefined) {
  if (!isPlanTier(planTier)) return "No plan is selected yet.";
  const plan = PLAN_TIERS[planTier];
  const allowance = SMS_ALLOWANCES.find((row) => row.tier === plan.label)?.allowance ?? "SMS allowance follows the plan";
  return `${plan.label} is $${plan.monthlyExGst.toLocaleString("en-AU")} / 4 wks, AUD + GST. ${plan.lead ?? ""} ${allowance}.`;
}

export async function livePortalFacts(section: AssistantSection, customerId?: string): Promise<LivePortalFacts> {
  const empty = { summary: "", needs: "", mobe: "", medical: "", pay: "", tenant: "" };
  if (!customerId) return empty;
  try {
    const [customer, sites, vacancies, loaded, state] = await Promise.all([
      getCustomer(customerId),
      getSites(customerId),
      getVacancies(customerId),
      loadOnboard(customerId),
      readPortalState(),
    ]);
    const liveVacancies = vacancies.filter((vacancy) => vacancy.status !== "hired" && vacancy.status !== "closed");
    const vacancyLine = liveVacancies.length
      ? `Active vacancies: ${liveVacancies.map((vacancy) => `${vacancy.title} (${plainStatus(vacancy.status)}${vacancy.sites?.name ? `, ${vacancy.sites.name}` : ""})`).join("; ")}.`
      : "No active vacancies.";
    const needs = loaded.mobilising.filter((person) => !person.ready);
    const ready = loaded.mobilising.filter((person) => person.ready);
    const missingDocs = loaded.mobilising.map((person) => {
      const template = loaded.templates.find((row) => row.id === person.templateId);
      const missing = template
        ? templateItems(template).filter((item) => person.answers[item.id] !== "yes" && person.answers[item.id] !== "na").map((item) => item.title)
        : [];
      if (!missing.length) return "";
      return `${candidateName(person.candidate)} is missing ${missing.slice(0, 4).join(", ")}${missing.length > 4 ? ` and ${missing.length - 4} more` : ""}`;
    }).filter(Boolean);
    const medical = loaded.mobilising.filter((person) => person.medicalBooking);
    const pending = state.offers.filter((offer) => offer.status === "awaiting");
    const approved = state.offers.filter((offer) => offer.status === "approved");
    const done = customer ? setupDoneCount(customer, sites.length) : 0;
    const filled = customer ? isSetupFilled(customer, sites) : false;
    const approvedAccount = customer ? isAccountApproved(customer) : false;
    const setupLine = customer
      ? `Customer Set-up is ${done} of 6. Steps filled: ${filled ? "yes" : "no"}. Account approval: ${approvedAccount ? "approved" : customer.approval_status || "not approved"}.`
      : "Customer Set-up progress is not available.";
    const planLine = smsAllowance(customer?.plan_tier);
    const quoteLine = [
      pending.length
        ? `Pending Cobba Pay quotes: ${pending.map((offer) => `${offer.name}, ${offer.role}, ${offer.quote?.awardLabel || "award not saved"}, ${offer.rate}`).join("; ")}.`
        : "No Cobba Pay quotes are pending.",
      approved.length
        ? `Approved Cobba Pay quotes: ${approved.map((offer) => `${offer.name}, ${offer.role}, ${offer.quote?.awardLabel || "award not saved"}`).join("; ")}.`
        : "No Cobba Pay quotes are approved yet.",
    ].join(" ");
    const payWorkers = state.payWorkers.filter((worker) => !payWorkerReady(worker));
    const tenant = [
      customer ? `Customer ${customer.name}.` : "",
      setupLine,
      planLine,
      vacancyLine,
      `${loaded.mobilising.length} ${loaded.mobilising.length === 1 ? "person is" : "people are"} mobilising.`,
      missingDocs.length ? `Missing or outstanding documents: ${missingDocs.join(". ")}.` : "No missing mobilisation documents are recorded.",
      quoteLine,
    ].filter(Boolean).join(" ");

    return {
      summary: [
        vacancyLine,
        `${loaded.mobilising.length} ${loaded.mobilising.length === 1 ? "person is" : "people are"} mobilising.`,
        needs.length ? `${needs.length} still ${needs.length === 1 ? "has" : "have"} outstanding items.` : "Nobody mobilising has an outstanding item.",
        ready.length ? `${ready.length} ${ready.length === 1 ? "is" : "are"} ready to start.` : "Nobody is ready to start yet.",
        setupLine,
        planLine,
      ].join(" "),
      needs: needs.length
        ? needs.map((person) => `${candidateName(person.candidate)} has ${person.red} outstanding ${person.red === 1 ? "item" : "items"}, ${startLabel(person.start_date)}`).join(". ") + "."
        : "Nobody on Mobilising has an outstanding item.",
      mobe: ready.length
        ? ready.map((person) => `${candidateName(person.candidate)} is ready${person.mobeSentAt ? " and the Mobe Pack has been sent" : ", and the Mobe Pack is ready to send"}`).join(". ") + "."
        : "No Mobe Pack is ready yet. Every checklist item needs to be YES or N/A first.",
      medical: medical.length
        ? medical.map((person) => {
            const booking = person.medicalBooking;
            if (!booking) return "";
            return booking.status === "confirmed"
              ? `${candidateName(person.candidate)} has a confirmed medical booking`
              : `${candidateName(person.candidate)} has a medical booking requested`;
          }).filter(Boolean).join(". ") + "."
        : "No medical bookings are recorded yet.",
      pay: [
        quoteLine,
        payWorkers.length
          ? payWorkers.map((worker) => `${worker.name} is approved and still moving through payroll`).join(". ") + "."
          : "Every payroll worker on the list is Ready to start.",
      ].join(" "),
      tenant,
    };
  } catch {
    return empty;
  }
}
