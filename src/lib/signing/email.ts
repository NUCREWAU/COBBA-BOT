export function contractPreview(input: {
  to: string;
  first: string;
  role: string;
  client: string;
  documents: string[];
  link: string;
  company?: string;
}) {
  const company = (input.company || "").replace(/\s+/g, " ").trim() || "Onboarding";
  const subject = `Your ${company} documents are ready to sign`;
  const who = input.first || "there";
  const role = input.role || "role";
  const lines = [
    `Hi ${who},`,
    "",
    `Your ${role} documents are ready to review and sign.${input.client ? ` This is for ${input.client}.` : ""}`,
    "",
    "Documents",
    ...input.documents.map((title) => `- ${title}`),
    "",
    "Open your checklist and sign here:",
    input.link,
    "",
    "Your signed copy, with a Sydney audit certificate, is stored in Australia.",
    "",
    company,
    "Onboarding on autopilot",
    "From offer to mobilized",
  ];
  const body = lines.join("\n").slice(0, 1800);
  const timeline = `Would have emailed ${input.to}\nSubject: ${subject}\n\n${body}`;
  return { to: input.to, subject, body, timeline: timeline.slice(0, 3800) };
}

export function stageTwoLine() {
  return "Stage 1 is signed. Starting stage 2: the general onboarding form, site forms and reference checks.";
}
