import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { classFromText } from "../src/lib/documents/class";
import { renderPdf, splitSides } from "../src/lib/documents/clean";
import { DEFAULT_SEND, outboundLine, wouldHaveChecklist, wouldHavePack, wouldHaveReference, wouldHaveSigning } from "../src/lib/engine/copy";
import { chaseSms, checklistNudgeSms, checklistSend, checklistSms, checklistSubject, namedOutbound, signInSms, signingSubject } from "../src/lib/brand/outbound";
import { profileChecks } from "../src/lib/brand/profile-checks";
import { gatewayChat, grokOutputText, grokRequest, linesFrom } from "../src/lib/engine/grok";
import { applyNamePattern, packFileName } from "../src/lib/engine/name";
import { nextRunState, nextStep, perthClock, stepForItem, type BoardItem, type ItemSnapshot } from "../src/lib/engine/plan";
import { outboundOrigin } from "../src/lib/http/public-origin";
import { candidateSurface, cnameMatches, normaliseRootDomain, onboardingHost, tenantOrigin } from "../src/lib/brand/domain";
import { linkTokenOk, shortCode, SHORT_CODE_ALPHABET } from "../src/lib/http/short-code";
import { claimRefereeSms, mobileTextedRecently, normaliseMobile } from "../src/lib/references/mobile";
import { referenceInvite, referenceInviteSms, referenceNudgeSms, referenceSlot, refereeChaseSms } from "../src/lib/references/copy";
import { SMS_LIMIT, gsm7Ascii, prepareSms } from "../src/lib/sms/gsm";
import { parseRefereeRows } from "../src/lib/references/people";
import { candidateSections, masterPlan, readAnswers } from "../src/lib/forms/compose";
import { answersPdf } from "../src/lib/forms/pdf";
import { defaultSections } from "../src/lib/forms/master";
import { boardFromItems, rowLabel } from "../src/lib/platform/progress";
import { validAbn } from "../src/lib/portal/abn";
import { averageDays, parseAuDate, readiness, sectionsOf } from "../src/lib/portal/present";
import { maskSensitive } from "../src/lib/assistant/mask";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const sql = readFileSync("supabase/migrations/20261217200000_platform.sql", "utf8");
const actions = readFileSync("supabase/migrations/20261217210000_actions.sql", "utf8");
const engine = readFileSync("supabase/migrations/20261218020000_engine.sql", "utf8");
const clean = readFileSync("supabase/migrations/20261218040000_clean_documents.sql", "utf8");
const flow = readFileSync("supabase/migrations/20261218050000_flow.sql", "utf8");
const forms = readFileSync("supabase/migrations/20261218060000_forms.sql", "utf8");
const db = new PGlite({ extensions: { pgcrypto } });

async function main() {
const sample = boardFromItems([
  {
    id: "1",
    section_label: "Before start",
    section_order: 0,
    item_order: 0,
    title: "First",
    actor: "bot",
    requires_document: false,
    kind: "task",
    status: "done",
    note: null,
  },
  {
    id: "2",
    section_label: "Before start",
    section_order: 0,
    item_order: 1,
    title: "Second",
    actor: "person",
    requires_document: false,
    kind: "task",
    status: "queued",
    note: null,
  },
]);
assert(sample.percent === 50, "a half-finished checklist is 50 percent");
assert(validAbn("51824753556") && !validAbn("51824753557"), "an ABN is checked with its checksum");
assert(readiness([{ status: "done" }, { status: "na" }]) === 100, "N/A counts as complete");
assert(averageDays([{ start: "2026-01-01", doneOn: "2026-01-03" }]) === null, "average days stays blank under five finishes");
assert(averageDays(Array.from({ length: 5 }, () => ({ start: "2026-01-01", doneOn: "2026-01-03" }))) === 2, "average days shows once five mobilisations are finished");
assert(sectionsOf([{ id: "a", title: "Licence", status: "queued", note: null, actor: "bot", section: "Checks", sectionOrder: 0, itemOrder: 0, enabled: true, takesFile: true }])[0]?.now === "Cobba Bot is on: Licence", "the open item names what Cobba Bot is on");
assert(parseAuDate("18/12/2026") === "2026-12-18", "dates are read as day month year");
assert(parseAuDate("12/18/2026") === "", "a US month-first date is rejected");
assert(maskSensitive("TFN 123 456 789").includes("[TFN masked]"), "a tax file number is masked before any model call");
assert(maskSensitive("born 01/02/1990").includes("[date of birth masked]"), "a date of birth is masked before any model call");
assert(maskSensitive("passport PA1234567").includes("[passport masked]"), "a passport number is masked before any model call");
assert(maskSensitive("password: hunter2").includes("[masked]"), "a password is masked before any model call");
assert(!/grok|xai/i.test(maskSensitive("Ask Cobba Bot")), "masking does not invent a provider name");
assert(sample.active?.id === "2", "the working row is the first item that is not done");
assert(sample.active !== null && rowLabel(sample.active, "2") === "Queued", "a queued row reads Queued");

const noon = perthClock(new Date("2026-06-15T04:00:00.000Z"));
const night = perthClock(new Date("2026-06-15T14:00:00.000Z"));
assert(noon.awake && noon.hour === 12, "midday in Perth is inside the nudge window");
assert(!night.awake, "10pm in Perth is outside the nudge window");
assert(nextRunState("running", "pause") === "paused", "pause holds a deployed mobilisation");
assert(nextRunState("paused", "pause") === "paused", "pause does not change a paused mobilisation");
assert(nextRunState("archived", "pause") === "archived", "pause does not wake an archive");
assert(nextRunState("paused", "deploy") === "running", "deploy resumes a pause");
assert(nextRunState("archived", "deploy") === "running", "deploy brings an archive back");
assert(nextRunState("running", "archive") === "archived", "archive sets a mobilisation aside");

const waiting: ItemSnapshot = {
  status: "sent",
  kind: "document",
  actor: "person",
  requiresDocument: true,
  nudgeCount: 0,
  lastNudgedAt: null,
  sentAt: "2026-06-15T00:00:00.000Z",
  viewedAt: null,
  hasAcceptedFile: false,
  hasAnyFile: false,
  hasResult: false,
  checksOn: false,
  holdsOpen: false,
};
assert(nextStep({ ...waiting, status: "na" }, { awake: true, now: Date.parse("2026-06-15T08:00:00.000Z") }) === "wait", "an N/A item is finished");
assert(nextStep({ ...waiting, status: "queued", sentAt: null }, { awake: false, now: Date.parse("2026-06-15T14:00:00.000Z") }) === "progress", "a new item starts in progress");
assert(nextStep({ ...waiting, status: "in_progress", sentAt: null }, { awake: false, now: Date.parse("2026-06-15T14:00:00.000Z") }) === "send", "the first contact goes out even at night");
assert(nextStep(waiting, { awake: true, now: Date.parse("2026-06-15T01:00:00.000Z") }) === "wait", "the first chase waits four hours");
assert(nextStep(waiting, { awake: true, now: Date.parse("2026-06-15T04:00:00.000Z") }) === "nudge", "an unanswered item is chased in the daytime");
assert(
  nextStep(
    { ...waiting, status: "viewed", viewedAt: "2026-06-15T05:00:00.000Z" },
    { awake: true, now: Date.parse("2026-06-15T06:00:00.000Z") },
  ) === "progress",
  "a fresh view stays in progress",
);
assert(
  nextStep(
    { ...waiting, status: "viewed", viewedAt: "2026-06-15T00:00:00.000Z" },
    { awake: true, now: Date.parse("2026-06-15T05:00:00.000Z") },
  ) === "nudge",
  "a viewed item with nothing sent back is chased",
);
assert(nextStep(waiting, { awake: false, now: Date.parse("2026-06-15T14:00:00.000Z") }) === "wait", "nudges wait outside 7am to 7pm");
assert(nextStep({ ...waiting, nudgeCount: 3 }, { awake: true, now: Date.parse("2026-06-15T08:00:00.000Z") }) === "flag", "the third miss flags a person");
assert(nextStep({ ...waiting, status: "viewed", viewedAt: "2026-06-15T05:00:00.000Z", hasAnyFile: true }, { awake: true, now: Date.parse("2026-06-15T06:00:00.000Z") }) === "complete", "a stored file finishes the item when checks are off");
assert(
  packFileName({ person: "Jake Morrison", client: "Client A", site: "Site A", role: "Loader operator" }) ===
    "MORRISON_Jake_Client-A_Site-A_Loader-operator_MobePack.zip",
  "the pack uses a surname-first file name",
);
const grokBody = grokRequest([{ title: "Licence", kind: "document", step: "send" }], "grok-4.7");
assert(grokBody.model === "grok-4.7" && grokBody.store === false, "Grok is called without storing the prompt");
assert(
  grokOutputText({ output: [{ content: [{ type: "output_text", text: '{"send":"Hello there","nudge":"Still waiting"}' }] }] }) ===
    '{"send":"Hello there","nudge":"Still waiting"}',
  "the Grok reply text is read from the response",
);
assert(gatewayChat([{ title: "Licence", kind: "document", step: "send" }], "spacexai/grok-4.20-non-reasoning").model.startsWith("spacexai/grok-"), "the live site asks Grok");
assert(gatewayChat([{ title: "Licence", kind: "document", step: "send" }], "spacexai/grok-4.7").model === "spacexai/grok-4.7", "Ask COBBA can use the current gateway model");
assert(linesFrom('{"send":"Bring your licence today","nudge":"Still need your licence"}')?.nudge === "Still need your licence", "a Grok reply becomes the text");
assert(linesFrom("no json here") === null, "a reply that is not JSON is ignored");
assert(wouldHaveChecklist("General").startsWith("Would have sent the checklist"), "a missing text or email is logged and the flow continues");
assert(wouldHaveReference("Ada Lee").includes("Ada Lee"), "a missing referee email is logged");
assert(wouldHavePack("LEE_Ada_Pack.zip", "nate@nucrew.com.au").includes("The pack is stored"), "a missing pack email still stores the pack");
assert(wouldHaveSigning("Contract").includes("E-sign is not connected"), "a missing e-sign request is logged");
assert(outboundLine(false, "", DEFAULT_SEND) === DEFAULT_SEND, "a missing Grok reply still sends the standard line");
assert(outboundLine(true, "Bring your licence", DEFAULT_SEND) === "Bring your licence", "a Grok line is used when Grok answers");
assert(outboundLine(true, "Your Cobba Bot checklist is ready.", DEFAULT_SEND) === DEFAULT_SEND, "a product name in a Grok line is replaced");
assert(!/cobba/i.test(DEFAULT_SEND) && !/cobba/i.test(checklistSend("North Hire")) && !/cobba/i.test(checklistSubject("North Hire")) && !/cobba/i.test(signingSubject("North Hire")), "candidate outbound lines stay white-labeled");
assert(checklistSend("North Hire") === "Your North Hire checklist is ready.", "the standard text uses the company name");
assert(namedOutbound(true, "Bring your licence", "North Hire", checklistSend("North Hire")) === checklistSend("North Hire"), "a Grok line without the company name falls back to the company text");
assert(namedOutbound(true, "Your North Hire licence is still needed.", "North Hire", checklistSend("North Hire")) === "Your North Hire licence is still needed.", "a Grok line that already names the company is kept");
assert(signInSms("North Hire", "123456") === "Your North Hire sign-in code is 123456", "the sign-in text uses the company name");
assert(!/cobba/i.test(signInSms("North Hire", "123456")) && !/cobba/i.test(signInSms("", "123456")), "the sign-in text stays white-labeled");
assert(profileChecks({ name: "North Hire", logoPath: "logo", address: "1 King St", abn: "51824753556", acn: "123456789", phone: "0899999999", packEmail: "packs@example.com" }).complete, "a full business profile opens the gate");
assert(!profileChecks({ name: "North Hire", logoPath: null, address: "1 King St", abn: "51824753556", acn: "123456789", phone: "0899999999", packEmail: "packs@example.com" }).complete, "a missing logo keeps the gate closed");
assert(
  applyNamePattern("{SURNAME}, {First} - {Document}.pdf", { person: "Jake Morrison", document: "Drivers Licence", classCode: "MC" }) ===
    "MORRISON, Jake - Drivers Licence (MC).pdf",
  "a licence name includes the class",
);
assert(classFromText("Licence class MC") === "MC", "MC is read ahead of a single letter");
assert(classFromText("hello C") === "", "a stray letter is not a class");
assert(referenceSlot("Reference 2") === 2, "Reference 2 matches the second referee");
assert(
  referenceInvite("Mike", "John Stevens") ===
    "Hi Mike, John Stevens has listed you down as a referee. Please click this link to complete it at your earliest convenience. Thanks.",
  "the referee email uses the fixed sentence",
);
const smsToken = "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6";
assert(smsToken.length === 32, "the SMS checks use a real 32-character token");
const referenceUrl = `https://cobbabot.com.au/reference/${smsToken}`;
const trackUrl = `https://cobbabot.com.au/track/${smsToken}`;
const longFirst = "Alexandria-Cassandra Montgomery";
const longCandidate = "Montgomery Wellington-Smythe the Third";
const longCompany = "Northern Workforce Solutions International Holdings";
function assertSms(message: string, url: string | undefined, label: string) {
  assert(message.length > 0 && message.length <= SMS_LIMIT, `${label} stays within ${SMS_LIMIT} characters`);
  assert(gsm7Ascii(message) === message, `${label} stays plain GSM-7 ASCII`);
  if (url) assert(message.endsWith(url), `${label} keeps the full URL`);
  assert(!/cobba/i.test(message.replace(/https?:\/\/\S+/gi, " ")), `${label} stays white-labelled`);
}
const inviteSms = referenceInviteSms("Sarah", "Matt Spurling", "NUCREW", referenceUrl);
const nudgeSms = referenceNudgeSms("Sarah", "Matt Spurling", "NUCREW", referenceUrl);
assertSms(inviteSms, referenceUrl, "the reference invite SMS");
assertSms(nudgeSms, referenceUrl, "the reference nudge SMS");
assertSms(referenceInviteSms(longFirst, longCandidate, longCompany, referenceUrl), referenceUrl, "a long-name reference invite SMS");
assertSms(referenceNudgeSms(longFirst, longCandidate, longCompany, referenceUrl), referenceUrl, "a long-name reference nudge SMS");
assertSms(checklistSms("NUCREW Pty Ltd", "Matt", trackUrl), trackUrl, "the checklist SMS");
assertSms(checklistNudgeSms("NUCREW Pty Ltd", "Matt", trackUrl), trackUrl, "the checklist nudge SMS");
assertSms(checklistSms(longCompany, longFirst, trackUrl), trackUrl, "a long-name checklist SMS");
assertSms(checklistNudgeSms(longCompany, longFirst, trackUrl), trackUrl, "a long-name checklist nudge SMS");
assertSms(signInSms("North Hire", "123456"), undefined, "the sign-in SMS");
assertSms(signInSms(longCompany, "123456"), undefined, "a long-company sign-in SMS");
assertSms(chaseSms("Matt", "Drivers Licence, Medical, Police Check"), undefined, "the assistant chase SMS");
assertSms(chaseSms(longFirst, `${longCompany}, ${longCandidate}, ${longFirst}`), undefined, "a long assistant chase SMS");
assertSms(refereeChaseSms("Sarah"), undefined, "the assistant referee SMS");
assertSms(refereeChaseSms(longFirst), undefined, "a long-name assistant referee SMS");
assert(gsm7Ascii("Matt’s “checklist” — ready…") === "Matt's \"checklist\" - ready...", "smart punctuation becomes plain GSM-7 ASCII");
const fitted = prepareSms(`Hi Sarah, please complete this reference today and also tomorrow if you can. ${referenceUrl}`);
assert(fitted.length <= SMS_LIMIT && fitted.endsWith(referenceUrl), "the SMS safety net keeps the full URL");
assert(outboundOrigin("cobba-bot-git-cursor.vercel.app") === "https://cobbabot.com.au", "a Vercel host is not used in outbound links");
assert(outboundOrigin("cobbabot.com.au") === "https://cobbabot.com.au", "the live host stays on outbound links");
const short = shortCode();
assert(short.length === 8, "a new short code is 8 characters");
assert([...short].every((char) => SHORT_CODE_ALPHABET.includes(char)), "a short code uses the unambiguous alphabet");
assert(!/[01iloOIL]/.test(short), "a short code avoids ambiguous characters");
const shorts = new Set(Array.from({ length: 40 }, () => shortCode()));
assert(shorts.size === 40, "short codes do not collide in a small batch");
assert(linkTokenOk("a8f3k9"), "a 6-character token is accepted");
assert(linkTokenOk("x4m9q2b7"), "an 8-character token is accepted");
assert(linkTokenOk(smsToken), "an existing 32-character token stays accepted");
assert(!linkTokenOk("short"), "a token under 6 characters is refused");
assert(normaliseRootDomain("https://Onboarding.NUCREW.com.au/") === "nucrew.com.au", "a root domain is normalised");
assert(onboardingHost("nucrew.com.au") === "onboarding.nucrew.com.au", "the onboarding host is onboarding plus the root domain");
assert(tenantOrigin({}) === "https://cobbabot.com.au", "an unverified tenant stays on the live origin");
assert(tenantOrigin({ custom_domain: "onboarding.nucrew.com.au", domain_verified_at: null }) === "https://cobbabot.com.au", "links wait until the domain is verified");
assert(
  tenantOrigin({ custom_domain: "onboarding.nucrew.com.au", domain_verified_at: "2026-12-20T00:00:00Z" }) === "https://onboarding.nucrew.com.au",
  "a verified domain becomes the outbound origin",
);
assert(!tenantOrigin({ custom_domain: "cobba-bot.vercel.app", domain_verified_at: "2026-12-20T00:00:00Z" }).includes("vercel.app"), "a Vercel host is never the tenant origin");
assert(cnameMatches(["cname.vercel-dns.com."]), "the Vercel CNAME verifies the domain");
assert(candidateSurface("/onboarding/short"), "a short onboarding path stays on the candidate surface");
assert(!candidateSurface("/"), "the marketing home is not a candidate surface");
assert(normaliseMobile("0402 602 704") === "0402602704", "a spaced mobile normalises");
assert(normaliseMobile("+61 402 602 704") === "0402602704", "an international mobile normalises to the same local number");
const seenMobiles = new Set<string>();
assert(claimRefereeSms(seenMobiles, "0402 602 704"), "the first referee SMS for a mobile is allowed");
assert(!claimRefereeSms(seenMobiles, "+61402602704"), "the same mobile is not texted twice in one run");
assert(
  mobileTextedRecently([{ mobile: "0402602704", sentAt: new Date().toISOString(), nudgedAt: null }], "0402 602 704", Date.now()),
  "a mobile texted moments ago stays inside the recent window",
);
const whiteReference = "https://onboarding.nucrew.com.au/reference/a8f3k9p2";
const whiteOnboarding = "https://onboarding.nucrew.com.au/onboarding/x4m9q2b7";
assert(whiteReference.length === 51, "the white-label reference URL is 51 characters");
assert(whiteOnboarding.length === 52, "the white-label onboarding URL is 52 characters");
assertSms(referenceInviteSms("Sarah", "Matt Spurling", "NUCREW", whiteReference), whiteReference, "a white-label reference invite SMS");
assertSms(referenceNudgeSms("Sarah", "Matt Spurling", "NUCREW", whiteReference), whiteReference, "a white-label reference nudge SMS");
assertSms(checklistSms("NUCREW Pty Ltd", "Matt", whiteOnboarding), whiteOnboarding, "a white-label checklist SMS");
assertSms(checklistNudgeSms("NUCREW Pty Ltd", "Matt", whiteOnboarding), whiteOnboarding, "a white-label checklist nudge SMS");
assertSms(referenceInviteSms(longFirst, longCandidate, longCompany, whiteReference), whiteReference, "a long white-label reference invite SMS");
assertSms(checklistSms(longCompany, longFirst, whiteOnboarding), whiteOnboarding, "a long white-label checklist SMS");
assert(inviteSms.length <= 160 && nudgeSms.length <= 160, "the sample reference texts stay in one SMS");
assert(parseRefereeRows([{ firstName: "Mike", surname: "Chen", company: "A", position: "Supervisor", email: "", mobile: "" }]).ok === false, "one referee is not enough");
const later: BoardItem = { ...waiting, status: "in_progress", sentAt: null, sectionOrder: 1 };
const earlier: BoardItem = { ...waiting, sectionOrder: 0 };
assert(stepForItem(later, [earlier, later], { awake: true, now: Date.parse("2026-06-15T08:00:00.000Z") }) === "wait", "a later section waits");
assert(
  stepForItem(later, [{ ...earlier, status: "done" }, later], { awake: false, now: Date.parse("2026-06-15T14:00:00.000Z") }) === "send",
  "the next section sends when the earlier one is done",
);
assert(
  stepForItem(later, [{ ...earlier, status: "na" }, later], { awake: false, now: Date.parse("2026-06-15T14:00:00.000Z") }) === "send",
  "an N/A section lets the next section start",
);
assert(
  nextStep({ ...waiting, status: "viewed", viewedAt: "2026-06-15T00:00:00.000Z", holdsOpen: true }, { awake: true, now: Date.parse("2026-06-15T05:00:00.000Z") }) === "nudge",
  "a reference stays open after the link is viewed",
);
const front = await sharp({ create: { width: 320, height: 200, channels: 3, background: "#123456" } }).jpeg().toBuffer();
const back = await sharp({ create: { width: 320, height: 200, channels: 3, background: "#654321" } }).jpeg().toBuffer();
const full = { rotation: 0, crop: { x: 0, y: 0, w: 1, h: 1 } };
const made = await renderPdf([front, back], [full, full]);
assert((await PDFDocument.load(made.pdf)).getPageCount() === 1, "front and back share one PDF page");
const card = await sharp({ create: { width: 180, height: 140, channels: 3, background: "#111111" } }).png().toBuffer();
const photo = await sharp({ create: { width: 600, height: 280, channels: 3, background: "#ffffff" } })
  .composite([
    { input: card, left: 30, top: 60 },
    { input: card, left: 390, top: 60 },
  ])
  .jpeg()
  .toBuffer();
assert((await splitSides(photo)).length === 2, "two cards in one photo are split");

const master = defaultSections();
const masterText = JSON.stringify(master).toLowerCase();
for (const topic of ["personal", "registration", "address", "emergency", "right_to_work", "tfn", "super", "bank", "licence", "tickets", "references", "medical", "police", "ppe", "availability", "travel", "site_access", "statutory", "consent"]) {
  assert(master.some((section) => section.key === topic), `the general form includes ${topic}`);
}
assert(!/bhp|rio tinto|nucrew|client name/.test(masterText), "the general form has no client names");
const personal = master.find((section) => section.key === "personal");
const blankPersonal = personal ? readAnswers(personal, {}, new Set()) : { ok: true as const, empty: false };
assert(!blankPersonal.ok && blankPersonal.empty, "an empty personal section is still to do");
const filledPersonal = personal
  ? readAnswers(personal, { given: "Ada", surname: "Lee", dob: "1990-01-01", mobile: "0400000000", email: "ada@example.com" }, new Set())
  : { ok: false as const };
assert(filledPersonal.ok, "a finished personal section is accepted");
const licence = master.find((section) => section.key === "licence");
const classed = licence
  ? readAnswers(licence, { class: "MC", expiry: "2028-01-01", state: "WA" }, new Set(["front"]))
  : { ok: false as const, classCode: "" };
assert(classed.ok && classed.classCode === "MC", "a licence keeps the class the candidate typed");
const registration = master.find((section) => section.key === "registration");
const blankRegistration = registration ? readAnswers(registration, {}, new Set()) : { ok: true as const, empty: false };
assert(!blankRegistration.ok, "registration needs a front");
const filedRegistration = registration ? readAnswers(registration, {}, new Set(["front"])) : { ok: false as const };
assert(filedRegistration.ok && filedRegistration.fileKeys.includes("front"), "registration files the front");
const siteAccess = master.find((section) => section.key === "site_access");
assert(siteAccess?.fields.some((field) => field.kind === "signature"), "site access takes a signature");
assert(master.some((section) => section.title === "Medical declaration"), "the medical declaration is a master section");
assert(master.some((section) => section.title === "Statutory declaration"), "the statutory declaration is a master section");
assert(master.some((section) => section.title === "PPE sizes"), "PPE is a master section");
assert(master.some((section) => section.title === "Travel"), "travel is a master section");
const shown = candidateSections({
  master,
  refereeCount: 2,
  items: [
    { id: "p", title: "Personal details", status: "done", kind: "task", masterKey: "personal", formFields: [], takesFile: true },
    { id: "d", title: "Drivers licence", status: "queued", kind: "document", masterKey: null, formFields: [], takesFile: true },
    { id: "s", title: "Site induction", status: "queued", kind: "document", masterKey: null, formFields: [{ key: "gate", label: "Gate", kind: "text", required: true }], takesFile: false },
  ],
});
assert(!shown.some((section) => section.key === "personal"), "a finished section is left off the form");
const skipped = candidateSections({
  master,
  refereeCount: 2,
  items: [
    { id: "n", title: "Drivers licence", status: "na", kind: "document", masterKey: null, formFields: [], takesFile: true },
  ],
});
assert(skipped.length === 0, "an N/A item is left off the candidate form");
assert(!shown.some((section) => section.key === "references"), "referees already on file are left off the form");
assert(shown.filter((section) => section.key === "licence").length === 1, "a matching template item is not asked twice");
assert(shown.some((section) => section.title === "Site induction"), "a site question is added to the one form");
assert(!shown.some((section) => section.key === "address"), "a general form section stays off when the checklist does not include it");
assert(shown.every((section) => section.itemId), "every shown section belongs to a deployed checklist item");
const plan = masterPlan(master, [{ id: "d", title: "Drivers licence", masterKey: null, kind: "document" }]);
assert(plan.claim.some((row) => row.id === "d" && row.masterKey === "licence" && row.requiresDocument), "an existing licence line is reused");
assert(!plan.insert.some((row) => row.masterKey === "licence"), "the general licence line is not copied twice");
assert(plan.insert.some((row) => row.title === "Reference 1" && !row.requiresDocument), "reference lines stay open for the referee");
const sheet = await answersPdf("Personal details", [{ label: "Surname", value: "Lee" }], "North Hire");
assert((await PDFDocument.load(sheet)).getPageCount() === 1, "answers are filed as a PDF");
assert(!sheet.toString("latin1").includes("Cobba"), "the filed answers PDF does not name the product");

await db.exec(`
  create extension if not exists pgcrypto;
  create schema if not exists auth;
  create table if not exists auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb not null default '{}'::jsonb
  );
  create or replace function auth.uid()
  returns uuid
  language sql
  stable
  as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create schema if not exists storage;
  create table if not exists storage.buckets (
    id text primary key,
    name text,
    public boolean
  );
  create table if not exists storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text,
    name text,
    owner uuid
  );
  create or replace function storage.foldername(name text)
  returns text[]
  language sql
  immutable
  as $$
    select string_to_array(name, '/')
  $$;
`);

await db.exec(sql);
await db.exec(actions);
await db.exec(engine);
await db.exec(clean);
await db.exec(flow);
await db.exec(forms);
await db.exec(readFileSync("supabase/migrations/20261218070000_signing.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261218120000_brand_logo.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261218130000_section_automation.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261218140000_item_enabled.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261218150000_business_profile.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261218160000_portal_shell.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261219010000_assistant.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261219010000_assistant.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261219172000_candidate_link.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261220214000_white_label_domain.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261220214000_white_label_domain.sql", "utf8"));

const ownerA = "11111111-1111-4111-8111-111111111111";
const ownerB = "22222222-2222-4222-8222-222222222222";

await db.exec(`
  insert into auth.users (id, email, raw_user_meta_data)
  values
    ('${ownerA}', 'a@example.com', '{"company":"Company A","full_name":"Ada"}'::jsonb),
    ('${ownerB}', 'b@example.com', '{"company":"Company B","full_name":"Bea"}'::jsonb);
`);

async function asUser<T>(userId: string, query: string): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.exec(`select set_config('request.jwt.claim.sub', '${userId}', true)`);
    await tx.exec("set local role authenticated");
    const result = await tx.query<T>(query);
    return result.rows;
  });
}

const inserted = await asUser<{ id: string }>(
  ownerA,
  `insert into public.clients (tenant_id, name)
   values (public.current_tenant_id(), 'Placeholder')
   returning id`,
);
assert(inserted.length === 1, "owner A can add a client in their own company");

const seenByB = await asUser<{ id: string }>(ownerB, "select id from public.clients");
assert(seenByB.length === 0, "company B cannot read company A's clients");

const seenByA = await asUser<{ name: string }>(ownerA, "select name from public.clients");
assert(seenByA.length === 1 && seenByA[0]?.name === "Placeholder", "company A still sees its own client");

const stolen = await asUser<{ id: string }>(
  ownerB,
  `update public.clients set name = 'Taken' where id = '${inserted[0]?.id}' returning id`,
);
assert(stolen.length === 0, "company B cannot update company A's client");

const audits = await asUser<{ entity: string }>(
  ownerA,
  "select entity from public.audit_log where action = 'insert' and entity = 'clients'",
);
assert(audits.length === 1, "adding a client writes an audit row");

const auditsForB = await asUser<{ id: string }>(
  ownerB,
  "select id from public.audit_log where entity = 'clients'",
);
assert(auditsForB.length === 0, "company B cannot read company A's audit log");

let blocked = false;
try {
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
  await asUser(ownerA, "select public.register_login_attempt('a@example.com')");
} catch (error) {
  blocked = String(error).includes("rate limited");
}
assert(blocked, "login attempts are rate limited");

const people = await db.query<{ n: number }>("select count(*)::int as n from public.candidates");
assert(people.rows[0]?.n === 0, "the database starts with no candidates");

const clientId = inserted[0]?.id;
const site = await asUser<{ id: string }>(
  ownerA,
  `insert into public.sites (tenant_id, client_id, name)
   values (public.current_tenant_id(), '${clientId}', 'Site')
   returning id`,
);
const role = await asUser<{ id: string }>(
  ownerA,
  `insert into public.roles (tenant_id, name)
   values (public.current_tenant_id(), 'Operator')
   returning id`,
);
const template = await asUser<{ id: string }>(
  ownerA,
  `insert into public.templates (tenant_id, client_id, site_id, role_id, name)
   values (public.current_tenant_id(), '${clientId}', '${site[0]?.id}', '${role[0]?.id}', 'Blank template')
   returning id`,
);
await asUser(
  ownerA,
  `insert into public.template_items
     (tenant_id, template_id, section_label, section_order, item_order, title, actor, kind)
   values
     (public.current_tenant_id(), '${template[0]?.id}', 'Before start', 0, 0, 'Collect a form', 'bot', 'task')`,
);
const candidate = await asUser<{ id: string }>(
  ownerA,
  `insert into public.candidates (tenant_id, full_name)
   values (public.current_tenant_id(), 'Example Person')
   returning id`,
);
const started = await asUser<{ start_mobilisation: string }>(
  ownerA,
  `select public.start_mobilisation('${candidate[0]?.id}', '${template[0]?.id}', current_date)`,
);
assert(Boolean(started[0]?.start_mobilisation), "a company can start a mobilisation from its own template");

const hidden = await asUser<{ id: string }>(ownerB, "select id from public.mobilisations");
assert(hidden.length === 0, "company B cannot read company A's mobilisation");
const hiddenItems = await asUser<{ id: string }>(ownerB, "select id from public.mobilisation_items");
assert(hiddenItems.length === 0, "company B cannot read company A's checklist");

await asUser(
  ownerA,
  `update public.mobilisation_items set status = 'na', note = 'Not required' where mobilisation_id = '${started[0]?.start_mobilisation}'`,
);
const marked = await asUser<{ status: string }>(
  ownerA,
  `select status from public.mobilisation_items where mobilisation_id = '${started[0]?.start_mobilisation}'`,
);
assert(marked[0]?.status === "na", "a company can mark its own item N/A");
await asUser(
  ownerA,
  `insert into public.contacts (tenant_id, mobilisation_id, by_name, channel, note)
   values (public.current_tenant_id(), '${started[0]?.start_mobilisation}', 'Ada', 'call', 'Confirmed the start')`,
);
const hiddenContacts = await asUser<{ id: string }>(ownerB, "select id from public.contacts");
assert(hiddenContacts.length === 0, "company B cannot read company A's contact history");
const ownContacts = await asUser<{ note: string }>(ownerA, "select note from public.contacts");
assert(ownContacts.length === 1 && ownContacts[0]?.note === "Confirmed the start", "company A can read its own contact history");

let copied = false;
try {
  await asUser(
    ownerB,
    `select public.start_mobilisation('${candidate[0]?.id}', '${template[0]?.id}', current_date)`,
  );
} catch (error) {
  copied = String(error).includes("not allowed");
}
assert(copied, "company B cannot start a mobilisation from company A's template");

await asUser(
  ownerA,
  `update public.template_items
   set form_fields = '[{"key":"gate","label":"Gate","kind":"text","required":true}]'::jsonb
   where template_id = '${template[0]?.id}'`,
);
const second = await asUser<{ start_mobilisation: string }>(
  ownerA,
  `select public.start_mobilisation('${candidate[0]?.id}', '${template[0]?.id}', current_date)`,
);
const copiedFields = await asUser<{ form_fields: { key?: string }[] }>(
  ownerA,
  `select form_fields from public.mobilisation_items
   where mobilisation_id = '${second[0]?.start_mobilisation}' and title = 'Collect a form'`,
);
assert(copiedFields[0]?.form_fields?.[0]?.key === "gate", "a site question is copied onto the mobilisation");
await asUser(
  ownerA,
  `insert into public.form_masters (tenant_id, definition)
   values (public.current_tenant_id(), '{"sections":[]}'::jsonb)`,
);
const hiddenMaster = await asUser<{ tenant_id: string }>(ownerB, "select tenant_id from public.form_masters");
assert(hiddenMaster.length === 0, "company B cannot read company A's general form");

const thread = await asUser<{ id: string }>(
  ownerA,
  `insert into public.assistant_threads (tenant_id, user_id)
   values (public.current_tenant_id(), '${ownerA}')
   returning id`,
);
assert(Boolean(thread[0]?.id), "company A can open its own assistant thread");
await asUser(
  ownerA,
  `insert into public.assistant_messages (tenant_id, user_id, thread_id, role, body)
   values (public.current_tenant_id(), '${ownerA}', '${thread[0]?.id}', 'user', 'Who needs me today?')`,
);
await asUser(
  ownerA,
  `insert into public.assistant_drafts (tenant_id, user_id, kind, payload)
   values (public.current_tenant_id(), '${ownerA}', 'sms', '{"body":"draft"}'::jsonb)`,
);
const hiddenThreads = await asUser<{ id: string }>(ownerB, "select id from public.assistant_threads");
const hiddenMessages = await asUser<{ id: string }>(ownerB, "select id from public.assistant_messages");
const hiddenDrafts = await asUser<{ id: string }>(ownerB, "select id from public.assistant_drafts");
assert(hiddenThreads.length === 0, "company B cannot read company A's assistant thread");
assert(hiddenMessages.length === 0, "company B cannot read company A's assistant messages");
assert(hiddenDrafts.length === 0, "company B cannot read company A's assistant drafts");
const ownMessages = await asUser<{ body: string }>(ownerA, "select body from public.assistant_messages");
assert(ownMessages.length === 1 && ownMessages[0]?.body === "Who needs me today?", "company A can read its own assistant history");
let stolenThread = false;
try {
  await asUser(
    ownerB,
    `insert into public.assistant_messages (tenant_id, user_id, thread_id, role, body)
     values (public.current_tenant_id(), '${ownerB}', '${thread[0]?.id}', 'user', 'stolen')`,
  );
} catch {
  stolenThread = true;
}
const stolenRows = await asUser<{ id: string }>(ownerB, "select id from public.assistant_messages where body = 'stolen'");
assert(stolenThread || stolenRows.length === 0, "company B cannot write into company A's assistant thread");
const hiddenMobs = await asUser<{ id: string }>(ownerB, "select id from public.mobilisations");
assert(hiddenMobs.length === 0, "company B's assistant queries cannot see company A's mobilisations");

console.log("verify ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
