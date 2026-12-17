import { submitCandidateForm } from "@/lib/forms/submit";
import { STORAGE_MESSAGE } from "@/lib/supabase/admin";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ ok: false, saved: false, message: "That form could not be read." }, { status: 400 });
  }
  const result = await submitCandidateForm(token, form);
  const status = result.message === STORAGE_MESSAGE ? 503 : result.message === "This link is not active." ? 404 : 200;
  return Response.json(result, { status });
}
