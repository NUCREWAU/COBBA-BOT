import { STORAGE_MESSAGE } from "@/lib/supabase/admin";
import { submitSign } from "@/lib/signing/submit";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ ok: false, message: "That form could not be read." }, { status: 400 });
  }
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const result = await submitSign(token, form, {
    ip: forwarded || request.headers.get("x-real-ip") || "",
    userAgent: request.headers.get("user-agent") || "",
  });
  const status = result.message === STORAGE_MESSAGE ? 503 : result.ok ? 200 : 400;
  return Response.json(result, { status });
}
