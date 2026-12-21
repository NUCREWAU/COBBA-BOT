import "server-only";

import { maskSensitive } from "./mask";
import { sectionFacts, sectionSystemPrompt } from "./section-prompt";
import { ASSISTANT_PERSONAS, wantsEscalation, type AssistantSection } from "./sections";

const MODEL_URL = "https://api.x.ai/v1/chat/completions";

export type ChatTurn = { role: "user" | "assistant"; body: string };

function cleanReply(value: string) {
  return value
    .replace(/\b(grok|xai|x\.ai)\b/gi, "Cobba Bot")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

function fallbackReply(section: AssistantSection, question: string) {
  const q = question.toLowerCase();
  if (section === "setup") {
    if (q.includes("plan") || q.includes("bronze") || q.includes("silver") || q.includes("gold") || q.includes("price")) {
      return "Monthly plans are Bronze AUD $1,500, Silver AUD $3,000, and Gold AUD $4,500, plus GST. Choose a plan in Customer Set-up. Stripe bills from the active sign-up date.";
    }
    if (q.includes("approv") || q.includes("hello@") || q.includes("lock")) {
      return "The rest of the portal stays locked until all 6 set-up steps are filled and an authorised person at hello@cobbabot.com.au approves the account. You will get an email when it is live.";
    }
    return "Customer Set-up has 6 steps: company details and Hiring and Mobilisation contacts, sites, a Stripe monthly plan, terms of business, brand, then the credit application, credit check and insurance. After that, hello@cobbabot.com.au approves the account.";
  }
  if (section === "hire") {
    if (q.includes("shortlist") || q.includes("star") || q.includes("scor")) {
      return "The shortlist shows people who meet the must-haves. Star scoring ranks how closely each candidate matches the vacancy. Open a candidate to see the reasons, then book an interview.";
    }
    if (q.includes("interview") || q.includes("book")) {
      return "Open Interviews, choose a candidate, and book an available time. Cobba Bot confirms by SMS and email. It does not make phone calls.";
    }
    if (q.includes("sms") || q.includes("email") || q.includes("outreach")) {
      return "Candidate outreach is by SMS and email only. Cobba Bot contacts people in your company name and keeps a record of each message.";
    }
    return "Lodge a Vacancy with the JobAdder work type, category and sub-category, saved site, location, pay, roster, and must-haves. Add FIFO or DIDO travel, fly days, airport and accommodation when the roster is remote.";
  }
  if (section === "onboard") {
    if (q.includes("mobe") || q.includes("pack")) {
      return "A Mobe Pack goes out when every checklist item is YES or N/A. It is emailed to the Customer Set-up email with CC: hello@cobbabot.com.au. Then you choose Cobba Pay or hire directly.";
    }
    if (q.includes("template") || q.includes("deploy") || q.includes("checklist") || q.includes("medical") || q.includes("ticket")) {
      return "Pick a template on Add a new hire and deploy. Mobilising then shows the seven numbered sections, and each item is YES, NO or N/A. Cobba Bot follows up by SMS and email.";
    }
    return "Cobba Onboard starts on Add a new hire, then Mobilising. Ask who needs you, what is still NO, or when a Mobe Pack is ready.";
  }
  if (section === "pay") {
    if (q.includes("receipt") || q.includes("gst") || q.includes("stripe") || q.includes("billing") || q.includes("plan")) {
      return "Monthly plans are Bronze AUD $1,500, Silver AUD $3,000, and Gold AUD $4,500, plus GST. GST receipts are emailed after payment, and the Stripe billing portal is where you update the card or review invoices.";
    }
    if (q.includes("timesheet") || q.includes("astute") || q.includes("approv")) {
      return "Timesheets are submitted online in Astute Payroll every Monday morning by 10:00am AWST and approved by the designated Timesheet Approver. Direct hires do not enter Cobba Pay.";
    }
    return "A JobAdder placement sends the Astute Payroll link for bank, tax and super. Ready to start needs Payroll ready and 12% Super activated. Approve an offer with the Timesheet Approver and Accounts contacts.";
  }
  if (q.includes("leave") || q.includes("cancel")) {
    return "Leave COBBA BOT cancels at the end of the billing period you have already paid for. You keep access until that end date, and there are no further monthly charges after it.";
  }
  if (q.includes("team") || q.includes("access") || q.includes("user")) {
    return "Team access is managed in Settings. Admins and managers can update the account. Viewers can see the portal without changing billing or set-up.";
  }
  return "Settings covers account details, Stripe receipts, the billing portal, team access, and Leave COBBA BOT. Ask about any of those and I will point you to the right step.";
}

export async function answerSectionQuestion(input: {
  section: AssistantSection;
  question: string;
  accountFacts?: string;
  history?: ChatTurn[];
}) {
  const fallback = fallbackReply(input.section, input.question);
  const key = process.env.XAI_API_KEY?.trim();
  if (!key) return fallback;
  const history = (input.history ?? [])
    .slice(-8)
    .map((turn) => `${turn.role === "user" ? "Customer" : "Assistant"}: ${maskSensitive(turn.body).slice(0, 400)}`)
    .join("\n");
  try {
    const response = await fetch(MODEL_URL, {
      method: "POST",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.XAI_MODEL?.trim() || "grok-4.7",
        temperature: 0.2,
        messages: [
          { role: "system", content: sectionSystemPrompt(input.section) },
          {
            role: "user",
            content: `Section: ${ASSISTANT_PERSONAS[input.section].badge}\nFacts:\n${maskSensitive(sectionFacts(input.section, input.accountFacts)).slice(0, 2500)}\nRecent chat:\n${history || "None"}\nQuestion: ${maskSensitive(input.question).slice(0, 800)}\nDraft reply already prepared: ${fallback}`,
          },
        ],
      }),
    });
    if (!response.ok) return fallback;
    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    return cleanReply(payload.choices?.[0]?.message?.content ?? "") || fallback;
  } catch {
    return fallback;
  }
}

export function shouldEscalateQuestion(question: string, reply: string) {
  return wantsEscalation(question) || /send (?:this|your question) to the cobba bot team/i.test(reply);
}
