export function contractPreview(input: {
  to: string;
  first: string;
  role: string;
  client: string;
  documents: string[];
  link: string;
}) {
  const subject = "Your Cobba Bot documents are ready to sign";
  const who = input.first || "there";
  const role = input.role || "role";
  const lines = [
    `Hi ${who},`,
    "",
    `Your ${role} documents are ready to review and sign in Cobba Bot.${input.client ? ` This is for ${input.client}.` : ""}`,
    "",
    "Documents",
    ...input.documents.map((title) => `- ${title}`),
    "",
    "Open your checklist and sign here:",
    input.link,
    "",
    "Signing stays inside Cobba Bot. Your signed copy, with a Sydney audit certificate, is stored in Australia.",
    "",
    "Cobba Bot",
    "Your back office, on autopilot",
  ];
  const body = lines.join("\n").slice(0, 1800);
  const timeline = `Would have emailed ${input.to}\nSubject: ${subject}\n\n${body}`;
  return { to: input.to, subject, body, timeline: timeline.slice(0, 3800) };
}

export function stageTwoLine() {
  return "Stage 1 is signed. Starting stage 2: the general mobilisation form, site forms and reference checks.";
}
