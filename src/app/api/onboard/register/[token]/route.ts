import { submitRegistration } from '@/lib/hire/registration-submit';
import type { RegistrationDoc } from '@/lib/hire/registration-check';

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const form = await request.formData();
  const docs: RegistrationDoc[] = [];
  for (const [key, value] of form.entries()) {
    if (!key.startsWith('file-') || !(value instanceof File) || value.size < 1) continue;
    const itemId = key.slice(5);
    docs.push({
      itemId,
      fileName: value.name,
      issuedOn: String(form.get(`issued-${itemId}`) ?? '').trim() || undefined,
    });
  }
  const result = await submitRegistration(token, docs);
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
