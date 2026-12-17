import "server-only";

const SEND_URL = "https://api.transmitmessage.com/v2/sms";

/** Live texts stay off until Matt asks for them to go out. */
function smsLive() {
  return false;
}

export function kudositySettings() {
  return {
    key: (process.env.KUDOSITY_API_KEY ?? "").trim(),
    secret: (process.env.KUDOSITY_API_SECRET ?? "").trim(),
    sender: (process.env.KUDOSITY_SENDER ?? "").trim(),
  };
}

export function smsConfigured() {
  const settings = kudositySettings();
  return smsLive() && Boolean(settings.key && settings.secret && settings.sender);
}

function recipient(phone: string) {
  const compact = phone.replace(/[^\d]/g, "");
  if (compact.startsWith("0")) return `61${compact.slice(1)}`;
  return compact;
}

export async function sendSms(to: string, content: string) {
  const settings = kudositySettings();
  const destination = recipient(to);
  if (!smsLive() || !settings.key || !settings.secret || !settings.sender || destination.length < 8) return false;
  const token = Buffer.from(`${settings.key}:${settings.secret}`).toString("base64");
  try {
    const response = await fetch(SEND_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Basic ${token}`,
        "x-api-key": settings.key,
      },
      body: JSON.stringify({
        message: content.slice(0, 600),
        sender: settings.sender,
        recipient: destination,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
