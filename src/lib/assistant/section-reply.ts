import "server-only";

import { completeAssistantChat, priorChatTurns, type ChatTurn } from "./model";
import { maskSensitive } from "./mask";
import { livePortalFacts, type LivePortalFacts } from "./portal-facts";
import { sectionFacts, sectionSystemPrompt } from "./section-prompt";
import { ASSISTANT_PERSONAS, wantsEscalation, type AssistantSection } from "./sections";

export type { ChatTurn };

function pick(seed: string, options: string[]) {
  let total = 0;
  for (const char of seed) total = (total + char.charCodeAt(0)) % options.length;
  return options[total] ?? options[0];
}

function normalise(question: string) {
  return question.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'\s]/g, " ").replace(/\s+/g, " ").trim();
}

function smallTalk(section: AssistantSection, question: string) {
  const q = normalise(question);
  const badge = ASSISTANT_PERSONAS[section].badge;
  const help: Record<AssistantSection, string> = {
    setup: "I can walk you through the 6 set-up steps, the monthly plans, or why the portal is still locked.",
    hire: "I can help you lodge a vacancy, read the shortlist, or book an interview.",
    onboard: "I can tell you who needs you, what's still NO, or when a Mobe Pack is ready.",
    pay: "I can check who's Ready to start, what's still open on payroll, or when timesheets are due.",
    settings: "I can help with account details, receipts, team access, or leaving COBBA BOT.",
  };
  if (/\b(who are you|what are you|what can you do|what do you do|how can you help)\b/.test(q)) {
    return pick(q, [
      `I'm COBBA BOT, your teammate on ${badge}. ${help[section]} Ask me in plain words and I'll keep it straight.`,
      `G'day, I'm COBBA BOT on ${badge}. ${help[section]}`,
      `I'm the ${badge} assistant. Happy to help. ${help[section]}`,
    ]);
  }
  const short = q.split(" ").length <= 8;
  const workish = /\b(who needs|needs me|mobe|pack|medical|payroll|timesheet|vacancy|shortlist|interview|template|deploy|checklist|plan|locked|receipt)\b/.test(q);
  if (short && !workish && (/^(thanks|thank you|cheers|legend|appreciate it|ta)\b/.test(q) || /\b(thanks|cheers|thank you)\b/.test(q))) {
    return pick(q, [
      `No worries. Sing out whenever you need a hand with ${badge}.`,
      `Anytime. Happy to help on ${badge}.`,
      `Glad to. ${help[section]}`,
    ]);
  }
  const greeting = /^(hey|hi|hello|g'day|gday|howdy|yo|morning|good morning|afternoon|good afternoon|evening|good evening)\b/.test(q)
    || /\b(how are you|how's it going|hows it going|how are ya|how's things|how are things)\b/.test(q);
  if (!greeting || workish) return null;
  return "Thanks for the message — what can I help you with?";
}

function liveSlice(question: string, live: LivePortalFacts) {
  const q = question.toLowerCase();
  if (/vacanc/.test(q)) {
    const vacancy = live.summary.split(/(?<=\.)\s+/).find((part) => /vacanc/i.test(part));
    return vacancy || live.tenant;
  }
  if (/mobilis|missing|expir|who needs|document/.test(q)) {
    return [live.needs, live.summary].filter(Boolean).join(" ") || live.tenant;
  }
  if (/quote|pending|approved|payroll/.test(q)) return live.pay || live.tenant;
  if (/plan|allowance|subscription|tier|sms allowance|sms left|sms included/.test(q) || /set-?up/.test(q)) return live.tenant;
  if (/status|where are we/.test(q)) return live.tenant;
  return "";
}

function fallbackReply(section: AssistantSection, question: string, live: LivePortalFacts, history: { role: string; body: string }[] = []) {
  const chat = smallTalk(section, question);
  if (chat) return chat;
  const q = question.toLowerCase();
  const earlier = history.filter((turn) => turn.role === "user").at(-1)?.body;
  const followOn = earlier && earlier.toLowerCase() !== q ? ` Following on from “${earlier.slice(0, 80)}”.` : "";
  const liveBit = liveSlice(question, live);
  if (liveBit) return `Happy to help.${followOn} ${liveBit}`;
  if (section === "setup") {
    if (q.includes("plan") || q.includes("bronze") || q.includes("silver") || q.includes("gold") || q.includes("price")) {
      return "Plans are Bronze AUD $1,500, Silver AUD $3,000, and Gold AUD $5,500 a month, plus GST. Every plan includes 100k+ Database & Networks, a dedicated branded mobile number provided, a dedicated AI agent for your business, and full access to the Powered by NUCREW team to support workforce management across your business. Bronze includes 100 SMS / month and standard support. Silver includes 500 SMS / month and faster response support. Gold includes unlimited SMS, multi-site brand workspaces, custom compliance templates, priority onboarding and dedicated rollout, and enterprise support. If Bronze or Silver goes over the allowance, top-up packs and overage are billed at cost, AUD $0.08 + GST per SMS. Every plan also has zero markup on labour hire and payroll-managed services, and no sign-over period, so you can transition workers permanently anytime with a $0 fee. No lock-in. Billed every 4 weeks from the sign-up date, with 4 weeks' notice to cancel. All SEEK job ads are 30-day Branded StandOut advertisements. Approximate pricing is subject to the ad post, based on SEEK’s live rate for the role category and location at posting. SEEK ads and medicals are invoiced and direct debited at exact cost price, with zero markup.";
    }
    if (q.includes("approv") || q.includes("hello@") || q.includes("lock")) {
      return "The rest of the portal stays locked until all 6 set-up steps are filled and hello@cobbabot.com.au approves the account. You'll get an email when it's live.";
    }
    return live.tenant
      ? `Happy to help with Customer Set-up.${followOn} ${live.tenant}`
      : "Happy to help with Customer Set-up. There are 6 steps: company details and contacts, sites, a Stripe monthly plan, terms, brand, then credit and insurance. After that, hello@ approves the account.";
  }
  if (section === "hire") {
    if (q.includes("shortlist") || q.includes("star") || q.includes("scor")) {
      return "The shortlist is the people who meet the must-haves. Star scoring shows how closely each candidate matches the vacancy. Open someone to see why, then book an interview.";
    }
    if (q.includes("interview") || q.includes("book")) {
      return "Open Interviews, pick a candidate, and book a free time. I'll confirm by SMS and email. No phone calls.";
    }
    if (q.includes("sms") || q.includes("email") || q.includes("outreach")) {
      return "Candidate outreach is SMS and email only, in your company name, and each message is kept on the record.";
    }
    return live.tenant
      ? `Happy to help on Cobba Hire.${followOn} ${live.tenant}`
      : "Happy to help on Cobba Hire. Lodge a vacancy with the work type, category, saved site, location, pay, roster, and must-haves. If the roster is remote, add the FIFO or DIDO travel details too.";
  }
  if (section === "onboard") {
    if (q.includes("who needs") || q.includes("needs me") || /\bno\b/.test(q) || q.includes("outstanding")) {
      return live.needs ? `Here's who needs you right now. ${live.needs}` : "Open Mobilising to see who still has a NO item. I couldn't read the live list just then.";
    }
    if (q.includes("medical") || q.includes("booking")) {
      return live.medical ? `${live.medical} You can book from Mobilising with Knight Health, Sonic HealthPlus, Safe Work Laboratories, or Jobfit.` : "Book a medical from Mobilising. Choose Knight Health, Sonic HealthPlus, Safe Work Laboratories, or Jobfit.";
    }
    if (q.includes("mobe") || q.includes("pack")) {
      return live.mobe
        ? `${live.mobe} The pack is emailed to the Customer Set-up address with CC: hello@cobbabot.com.au, then you choose Cobba Pay or hire directly.`
        : "A Mobe Pack goes out when every checklist item is YES or N/A. It's emailed to the Customer Set-up address with CC: hello@cobbabot.com.au.";
    }
    if (q.includes("template") || q.includes("deploy") || q.includes("checklist") || q.includes("ticket")) {
      return "Pick a template on Add a new hire and hit Deploy. Mobilising then shows the seven numbered sections, and each item is YES, NO or N/A. Follow-ups go by SMS and email.";
    }
    return live.tenant
      ? `Happy to help on Cobba Onboard.${followOn} ${live.tenant}`
      : "Happy to help on Cobba Onboard. Start on Add a new hire, then Mobilising, or ask who needs you, what's still outstanding, or when a Mobe Pack is ready.";
  }
  if (section === "pay") {
    if (q.includes("receipt") || q.includes("gst") || q.includes("stripe") || q.includes("billing") || q.includes("plan")) {
      return "Plans are Bronze AUD $1,500, Silver AUD $3,000, and Gold AUD $5,500 a month, plus GST, billed every 4 weeks. GST receipts are emailed after payment, and the Stripe billing portal is where you update the card or check invoices.";
    }
    if (q.includes("invoice") || q.includes("wednesday") || q.includes("terms") || q.includes("debit")) {
      return "Weekly invoices go to the Billing & Accounts email every Wednesday, on 7-day terms, direct debited from the bank account saved in Customer Set-up. There is zero markup, only statutory on-costs, and no sign-over period.";
    }
    if (q.includes("timesheet") || q.includes("approv") || q.includes("quote") || q.includes("offer")) {
      return "Confirm company and billing first, including two Timesheet Approvers. Build the quote on Cobba Pay, tick I agree to these terms, and submit it to Pending. Then open the pending quote, confirm the start date as DD/MM/YYYY, and click Accept Offer & Approve Quote. Once the quote is approved, the client’s job is done.";
    }
    if (q.includes("ready") || q.includes("payroll") || q.includes("who") || q.includes("billing") || q.includes("company")) {
      return live.pay
        ? `Here's the payroll picture. ${live.pay} Once a quote is approved, the client’s job is done.`
        : "Confirm company and billing first, then approve pending quotes. Once a quote is approved, the client’s job is done.";
    }
    return live.pay
      ? `Happy to help on Cobba Pay.${followOn} ${live.pay}`
      : "Happy to help on Cobba Pay. Confirm company and billing first, then approve pending quotes. Direct hires stay out of Cobba Pay.";
  }
  if (q.includes("leave") || q.includes("cancel")) {
    return "Leave COBBA BOT starts with why you're leaving, then a 20% stay offer. If you continue, 4 weeks' notice applies and we'll show the final billing date and the access end date.";
  }
  if (q.includes("team") || q.includes("access") || q.includes("user")) {
    return "Team access lives in Settings. Admins and managers can update the account. Viewers can look around without changing billing or set-up.";
  }
  return "Happy to help in Settings. I can point you to account details, Stripe receipts, the billing portal, team access, or Leave COBBA BOT.";
}

export async function answerSectionQuestion(input: {
  section: AssistantSection;
  question: string;
  accountFacts?: string;
  customerId?: string;
  history?: ChatTurn[];
}) {
  const live = await livePortalFacts(input.section, input.customerId);
  const fallback = fallbackReply(input.section, input.question, live, input.history);
  const facts = [sectionFacts(input.section, input.accountFacts), live.tenant, live.summary, live.needs, live.mobe, live.medical, live.pay]
    .filter(Boolean)
    .join("\n");
  const reply = await completeAssistantChat({
    system: sectionSystemPrompt(input.section),
    history: priorChatTurns(input.history, input.question),
    user: `Section: ${ASSISTANT_PERSONAS[input.section].badge}\nFacts:\n${maskSensitive(facts).slice(0, 4000)}\nQuestion: ${maskSensitive(input.question).slice(0, 800)}\nDraft reply already prepared: ${fallback}`,
  });
  return maskSensitive(reply || fallback);
}

export function shouldEscalateQuestion(question: string, reply: string) {
  return wantsEscalation(question) || /send (?:this|your question) to the cobba bot team/i.test(reply);
}
