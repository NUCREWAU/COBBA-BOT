/**
 * Every message a candidate or client receives. Rules:
 * - Candidates never see the client's name before the interview invite.
 * - Cobba never phones. SMS and email only.
 * - Australian spelling. dd/mm/yyyy.
 */
export const msg = {
  interviewAsk: (first: string, role: string, slot: string, mode: string) =>
    `Hi ${first}, great news. The hiring manager would like to interview you for ${role} on ${slot} (${mode}). Reply YES to confirm or NO to choose another time.`,
  interviewBooked: (mode: string) =>
    `You're booked. Your invite with the time and ${mode === 'Teams' ? 'Teams link' : 'phone details'} is on its way from hello@cobbabot.com.au.`,
  interviewPickAnother: (first: string, link: string) =>
    `No problem, ${first}. Choose a time that suits you here: ${link}`,
  reminderDay: (first: string, slot: string, mode: string) => `Hi ${first}, a reminder: your ${mode} interview is tomorrow, ${slot}.`,
  reminderHour: (first: string, mode: string) => `Hi ${first}, your ${mode} interview starts in an hour. Good luck.`,
  notThisTime: (first: string, role: string) =>
    `Hi ${first}, thanks for your time on the ${role} role. The team has decided to go another way this time. We'll keep you in mind for future roles.`,
  clientDecide: (first: string, name: string, link: string) =>
    `Hi ${first}, how did it go with ${name}? Make your decision in the portal: ${link}`,
  clientDeclined: (name: string, link: string) => `${name} can't make that time and has been sent a link to choose another. ${link}`,
};

export function inviteHtml(p: { clientFirst: string; candidateName: string; role: string; site: string; slot: string; mode: 'teams' | 'phone'; candidateMobile?: string | null }) {
  const how = p.mode === 'teams'
    ? 'Join with the Microsoft Teams link in this invite.'
    : `This is a phone interview. ${p.clientFirst} will call ${p.candidateName} on ${p.candidateMobile ?? 'the number on file'}.`;
  return `<p>Hi ${p.clientFirst} and ${p.candidateName},</p>
<p>Thanks for making the time. This invite introduces you both for the <b>${p.role}</b> role at ${p.site}.</p>
<p><b>When:</b> ${p.slot}<br><b>How:</b> ${how}</p>
<p>${p.clientFirst}, after the interview you'll get a message asking how it went. Make your decision in the Cobba Hire portal: Hire, Second interview or Not this time.</p>
<p>Kind regards,<br>Cobba Hire<br><span style="color:#888">Powered by NUCREW · hello@cobbabot.com.au</span></p>`;
}
