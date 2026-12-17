import "server-only";

export function documentChecksEnabled() {
  return process.env.XAI_DOCUMENT_CHECKS === "on" && Boolean(process.env.XAI_API_KEY);
}

export async function checkDocument(file: { bytes: Uint8Array; mime: string }) {
  if (!documentChecksEnabled()) return { ran: false as const, status: "pending" as const };
  if (!file.mime.startsWith("image/")) return { ran: true as const, status: "pending" as const };
  try {
    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.XAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.XAI_DOCUMENT_MODEL || "grok-4",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Reply with exactly ACCEPTED or FLAGGED. Flag a blank or unreadable onboarding image. Do not describe it.",
              },
              {
                type: "image_url",
                image_url: { url: `data:${file.mime};base64,${Buffer.from(file.bytes).toString("base64")}` },
              },
            ],
          },
        ],
      }),
    });
    if (!response.ok) return { ran: true as const, status: "pending" as const };
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const answer = body.choices?.[0]?.message?.content ?? "";
    if (answer.includes("FLAGGED")) return { ran: true as const, status: "flagged" as const };
    if (answer.includes("ACCEPTED")) return { ran: true as const, status: "accepted" as const };
    return { ran: true as const, status: "pending" as const };
  } catch {
    return { ran: true as const, status: "pending" as const };
  }
}
