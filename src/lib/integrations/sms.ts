import "server-only";

const SEND_URL = "https://api.transmitsms.com/send-sms.json";

export function kudositySettings() {
  return {
    key: (process.env.KUDOSITY_API_KEY ?? "").trim(),
    secret: (process.env.KUDOSITY_API_SECRET ?? "").trim(),
    sender: (process.env.KUDOSITY_SENDER ?? "").trim(),
  };
}

export function smsConfigured() {
  const settings = kudositySettings();
  return Boolean(settings.key && settings.secret && settings.sender);
}

export function smsWordingAllowed(content: string) {
  const message = content.replace(/\s+/g, " ").trim().slice(0, 600);
  if (!message) return false;
  const wording = message.replace(/https?:\/\/\S+/gi, " ");
  return !/cobba/i.test(wording);
}

function recipient(phone: string) {
  const compact = phone.replace(/[^\d]/g, "");
  if (compact.startsWith("0")) return `61${compact.slice(1)}`;
  return compact;
}

export async function sendSms(to: string, content: string) {
  const settings = kudositySettings();
  const destination = recipient(to);
  const message = content.replace(/\s+/g, " ").trim().slice(0, 600);
  if (!smsConfigured() || destination.length < 8) return false;
  if (!smsWordingAllowed(message)) {
    console.error("sms wording refused");
    return false;
  }
  const token = Buffer.from(`${settings.key}:${settings.secret}`).toString("base64");
  const body = new URLSearchParams({
    message,
    to: destination,
    from: settings.sender,
  });
  try {
    const response = await fetch(SEND_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        Authorization: `Basic ${token}`,
      },
      body,
    });
    const payload = (await response.json().catch(() => null)) as { error?: { code?: string; description?: string } } | null;
    const ok = response.ok && payload?.error?.code === "SUCCESS";
    if (!ok) console.error("sms send failed", response.status, payload?.error?.code ?? "no-code", payload?.error?.description ?? "");
    return ok;
  } catch {
    console.error("sms send failed", "network");
    return false;
  }
}
