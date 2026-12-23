import "server-only";

export function grokCallConfigured() {
  return Boolean(
    process.env.XAI_API_KEY?.trim() ||
      process.env.COBBA_XAI_API_KEY?.trim() ||
      process.env.AI_GATEWAY_API_KEY?.trim() ||
      process.env.VERCEL_OIDC_TOKEN?.trim() ||
      process.env.VERCEL,
  );
}

export async function gatewayToken() {
  const key = process.env.AI_GATEWAY_API_KEY?.trim();
  if (key) return key;
  try {
    const { getVercelOidcToken } = await import("@vercel/oidc");
    const token = (await getVercelOidcToken()) || "";
    if (token) return token;
  } catch {
    // The deployment sign-in is missing until this process is running on Vercel.
  }
  return process.env.VERCEL_OIDC_TOKEN?.trim() || "";
}
