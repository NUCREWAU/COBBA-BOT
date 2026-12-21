import 'server-only';
import { sendEmail } from './integrations/graph';

export const MOBE_CC = { name: 'COBBA BOT', email: 'hello@cobbabot.com.au' };

export async function sendMobePackEmail(input: {
  toName: string;
  toEmail: string;
  workerName: string;
  role: string;
  site: string;
  startDate: string;
}) {
  const html = `
    <p>The Mobilisation Pack for ${input.workerName} is ready.</p>
    <p>${input.role} · ${input.site}<br>Start ${input.startDate}</p>
    <p>This pack was sent to the Customer Set-up email, with CC: ${MOBE_CC.email}.</p>
    <p>COBBA BOT contacts people by SMS and email only.</p>
  `;
  await sendEmail(
    { name: input.toName, email: input.toEmail },
    `Mobe Pack · ${input.workerName}`,
    html,
    [MOBE_CC],
  );
}
