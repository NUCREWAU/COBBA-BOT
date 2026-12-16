import { connection } from "next/server";

/**
 * Grok assist stub. Reads XAI_API_KEY and never calls the model from this foundation.
 */
export async function POST() {
  await connection();
  const configured = Boolean(process.env.XAI_API_KEY);
  return Response.json(
    {
      ok: false,
      configured,
      message: configured
        ? "Grok is configured, but this foundation does not call it yet."
        : "XAI_API_KEY is not set. COBBA BOT did not call Grok.",
    },
    { status: 501 },
  );
}
