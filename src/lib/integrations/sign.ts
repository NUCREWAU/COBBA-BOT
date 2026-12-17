import "server-only";

export function signingConfigured() {
  return Boolean(
    process.env.DOCUSIGN_ACCESS_TOKEN && process.env.DOCUSIGN_ACCOUNT_ID && process.env.DOCUSIGN_BASE_URL,
  );
}

export async function sendEnvelope(input: { email: string; name: string; note: string }) {
  if (!signingConfigured()) return { sent: false as const };
  const base = process.env.DOCUSIGN_BASE_URL!.replace(/\/$/, "");
  const account = process.env.DOCUSIGN_ACCOUNT_ID!;
  const document = Buffer.from(input.note.slice(0, 2000) || "Please sign.").toString("base64");
  try {
    const response = await fetch(`${base}/restapi/v2.1/accounts/${account}/envelopes`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.DOCUSIGN_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        emailSubject: "A document is ready to sign",
        status: "sent",
        recipients: {
          signers: [{ email: input.email, name: input.name, recipientId: "1" }],
        },
        documents: [{ documentBase64: document, name: "Request", fileExtension: "txt", documentId: "1" }],
      }),
    });
    return { sent: response.ok as boolean };
  } catch {
    return { sent: false as const };
  }
}
