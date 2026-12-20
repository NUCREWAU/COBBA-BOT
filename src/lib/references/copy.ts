import { fitSms, gsm7Ascii, shortenField, shrinkSms } from "@/lib/sms/gsm";

export function referenceInvite(firstName: string, candidateName: string, company?: string) {
  const who = firstName.trim() || "there";
  const candidate = candidateName.trim() || "A candidate";
  const from = company?.replace(/\s+/g, " ").trim();
  const listed = from ? `${candidate} from ${from}` : candidate;
  return `Hi ${who}, ${listed} has listed you down as a referee. Please click this link to complete it at your earliest convenience. Thanks.`;
}

function refereeBits(firstName: string, candidateName: string, company: string, url: string) {
  return {
    who: gsm7Ascii(firstName) || "there",
    person: gsm7Ascii(candidateName) || "A candidate",
    org: gsm7Ascii(company),
    link: gsm7Ascii(url),
  };
}

function shrinkReferee(bits: { who: string; person: string; org: string }) {
  if (bits.org.length > 0) {
    bits.org = shortenField(bits.org);
    return true;
  }
  if (bits.person.length > 1) {
    bits.person = shortenField(bits.person, 1);
    return true;
  }
  if (bits.who.length > 1) {
    bits.who = shortenField(bits.who, 1);
    return true;
  }
  return false;
}

export function referenceInviteSms(firstName: string, candidateName: string, company: string, url: string) {
  const bits = refereeBits(firstName, candidateName, company, url);
  return shrinkSms(
    () => {
      const listed = bits.org ? `${bits.person} (${bits.org})` : bits.person;
      return `Hi ${bits.who}, ${listed} listed you as a referee. Please complete: ${bits.link}`;
    },
    () => shrinkReferee(bits),
  );
}

export function referenceNudgeSms(firstName: string, candidateName: string, company: string, url: string) {
  const bits = refereeBits(firstName, candidateName, company, url);
  return shrinkSms(
    () => {
      const listed = bits.org ? `${bits.person}'s (${bits.org})` : `${bits.person}'s`;
      return `Hi ${bits.who}, quick reminder to complete ${listed} reference: ${bits.link}`;
    },
    () => shrinkReferee(bits),
  );
}

export function refereeChaseSms(firstName: string) {
  const who = gsm7Ascii(firstName) || "there";
  return fitSms(`Hi ${who}, a reference is still needed. Please reply when you can.`);
}

export function referenceSlot(title: string) {
  const match = title.match(/\breference\s*(\d+)\b/i);
  if (!match) return null;
  const slot = Number(match[1]);
  return slot >= 1 && slot <= 20 ? slot : null;
}
