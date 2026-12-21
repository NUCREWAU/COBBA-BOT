export const ASSISTANT_SECTIONS = ["setup", "hire", "onboard", "pay", "settings"] as const;

export type AssistantSection = (typeof ASSISTANT_SECTIONS)[number];

export type AssistantAction = {
  label: string;
  href?: string;
  kind: "link" | "billing" | "escalate";
};

export type AssistantPersona = {
  section: AssistantSection;
  title: string;
  badge: string;
  pill: string;
  greeting: string;
  chips: string[];
  actions: AssistantAction[];
  subjectTag: string;
};

export const ASSISTANT_PERSONAS: Record<AssistantSection, AssistantPersona> = {
  setup: {
    section: "setup",
    title: "Cobba Set-up Assistant",
    badge: "Customer Set-up",
    pill: "Ask Cobba Set-up",
    greeting:
      "I can walk you through the 6-step Customer Set-up checklist and whether hello@cobbabot.com.au has approved the account. Ask about company details, contacts, sites, Stripe plans, terms, brand, or the credit and insurance step.",
    chips: [
      "What are the 6 set-up steps?",
      "Which monthly plans are available?",
      "Why is the rest of the portal locked?",
      "Has hello@ approved this account?",
    ],
    actions: [
      { label: "Company details", href: "/portal/setup#company", kind: "link" },
      { label: "Sites", href: "/portal/setup#sites", kind: "link" },
      { label: "Monthly plan", href: "/portal/setup#billing", kind: "link" },
      { label: "Open billing portal", kind: "billing" },
    ],
    subjectTag: "[Cobba Set-up]",
  },
  hire: {
    section: "hire",
    title: "Cobba Hire Assistant",
    badge: "Cobba Hire",
    pill: "Ask Cobba Hire",
    greeting:
      "I can help you lodge a vacancy, read a shortlist, book an interview, and follow SMS and email outreach. Ask about work types, categories, locations, must-haves, or FIFO and DIDO details.",
    chips: [
      "How do I lodge a vacancy?",
      "How does shortlist scoring work?",
      "How do I book an interview?",
      "How does SMS and email outreach work?",
    ],
    actions: [
      { label: "Lodge a vacancy", href: "/portal/hire/lodge", kind: "link" },
      { label: "Open shortlist", href: "/portal/hire/shortlist", kind: "link" },
      { label: "Open interviews", href: "/portal/hire/interviews", kind: "link" },
    ],
    subjectTag: "[Cobba Hire]",
  },
  onboard: {
    section: "onboard",
    title: "Cobba Onboard Assistant",
    badge: "Cobba Onboard",
    pill: "Ask Cobba Onboard",
    greeting:
      "I can help with templates, adding a hire, the Mobilising checklist, and when a Mobe Pack is sent by email with CC to hello@cobbabot.com.au.",
    chips: [
      "Who needs me today?",
      "How do I deploy a hire?",
      "What is on a mobilisation template?",
      "When is a Mobe Pack sent?",
    ],
    actions: [
      { label: "Create a new template", href: "/portal/onboard/templates", kind: "link" },
      { label: "Add a new hire", href: "/portal/onboard/add", kind: "link" },
      { label: "Mobilising", href: "/portal/onboard/mobilising", kind: "link" },
    ],
    subjectTag: "[Cobba Onboard]",
  },
  pay: {
    section: "pay",
    title: "Cobba Pay Assistant",
    badge: "Cobba Pay",
    pill: "Ask Cobba Pay",
    greeting:
      "I can explain offers, Timesheet Approver and Accounts details, the payroll checklist, and Astute Payroll timesheets. Direct hires stay out of Cobba Pay.",
    chips: [
      "Who enters Cobba Pay?",
      "What do I capture when I approve an offer?",
      "Where are timesheets approved?",
      "What is on the payroll checklist?",
    ],
    actions: [
      { label: "Open billing portal", kind: "billing" },
      { label: "GST receipts", href: "/portal/setup#billing", kind: "link" },
      { label: "Timesheets", href: "/portal/pay/timesheets", kind: "link" },
    ],
    subjectTag: "[Cobba Pay]",
  },
  settings: {
    section: "settings",
    title: "Cobba Account Assistant",
    badge: "Settings",
    pill: "Ask Cobba Account",
    greeting:
      "I can help with account details, Stripe receipts, the billing portal, team access, and Leave COBBA BOT cancellation rules.",
    chips: [
      "How do I update account details?",
      "Where are Stripe receipts and the billing portal?",
      "How does team access work?",
      "What happens if I leave COBBA BOT?",
    ],
    actions: [
      { label: "Open billing portal", kind: "billing" },
      { label: "Customer set-up", href: "/portal/setup", kind: "link" },
      { label: "Leave COBBA BOT", href: "/portal/settings", kind: "link" },
    ],
    subjectTag: "[Cobba Account]",
  },
};

export function isAssistantSection(value: unknown): value is AssistantSection {
  return typeof value === "string" && (ASSISTANT_SECTIONS as readonly string[]).includes(value);
}

/** Candidate and referee pages stay white-labelled, with no COBBA BOT assistant. */
export function assistantBlockedPath(pathname: string) {
  return (
    pathname === "/c" ||
    pathname.startsWith("/c/") ||
    pathname === "/i" ||
    pathname.startsWith("/i/") ||
    pathname === "/onboarding" ||
    pathname.startsWith("/onboarding/") ||
    pathname === "/track" ||
    pathname.startsWith("/track/") ||
    pathname === "/reference" ||
    pathname.startsWith("/reference/")
  );
}

export function sectionFromPathname(pathname: string): AssistantSection | null {
  if (assistantBlockedPath(pathname)) return null;
  if (pathname === "/portal" || pathname.startsWith("/portal/hire")) return "hire";
  if (pathname.startsWith("/portal/setup")) return "setup";
  if (pathname.startsWith("/portal/onboard")) return "onboard";
  if (pathname.startsWith("/portal/pay")) return "pay";
  if (pathname.startsWith("/portal/settings")) return "settings";
  if (pathname === "/app" || pathname.startsWith("/app/")) return "onboard";
  return null;
}

export function personaForPath(pathname: string) {
  const section = sectionFromPathname(pathname);
  return section ? ASSISTANT_PERSONAS[section] : null;
}

export function wantsEscalation(text: string) {
  return /\b(escalat(?:e|ion)|ask (?:the )?cobba bot team|send (?:this |it |my question )?to cobba bot|speak to (?:a |the )?(?:person|human|team)|talk to (?:a |the )?(?:person|human|team)|contact hello@|need a (?:person|human))\b/i.test(
    text,
  );
}
