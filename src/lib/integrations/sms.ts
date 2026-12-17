import "server-only";

export function smsConfigured() {
  return Boolean(process.env.KUDOSITY_API_KEY && process.env.KUDOSITY_API_SECRET);
}

export async function sendSms(to: string, content: string) {
  if (!smsConfigured()) return false;
  const key = process.env.KUDOSITY_API_KEY!;
  const secret = process.env.KUDOSITY_API_SECRET!;
  const url = process.env.KUDOSITY_API_URL || "https://api.kudosity.com/v1/messages";
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        messages: [{ content: content.slice(0, 600), destination_number: to, format: "SMS" }],
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
