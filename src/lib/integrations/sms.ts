import "server-only";

const SEND_URL = "https://api.transmitmessage.com/v2/sms";

function sender() {
  return (process.env.KUDOSITY_SENDER ?? "").trim();
}

export function smsConfigured() {
  return Boolean(process.env.KUDOSITY_API_KEY && sender());
}

function recipient(phone: string) {
  const compact = phone.replace(/[^\d]/g, "");
  if (compact.startsWith("0")) return `61${compact.slice(1)}`;
  return compact;
}

export async function sendSms(to: string, content: string) {
  const from = sender();
  const key = process.env.KUDOSITY_API_KEY;
  const destination = recipient(to);
  if (!key || !from || destination.length < 8) return false;
  try {
    const response = await fetch(SEND_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "x-api-key": key,
      },
      body: JSON.stringify({
        message: content.slice(0, 600),
        sender: from,
        recipient: destination,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
