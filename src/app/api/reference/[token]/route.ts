import { submitReference } from "@/lib/references/submit";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.redirect(new URL(`/reference/${token}?error=Check%20the%20form.`, request.url), 303);
  }
  const result = await submitReference(token, form);
  const next = result.ok ? `/reference/${token}?done=1` : `/reference/${token}?error=${encodeURIComponent(result.message)}`;
  return Response.redirect(new URL(next, request.url), 303);
}
