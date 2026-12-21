import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { hireDemoEnabled } from '@/lib/hire/demo-flag';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const nextParam = req.nextUrl.searchParams.get('next') ?? '/portal/hire';
  const next = nextParam.startsWith('/portal') ? nextParam : '/portal/hire';
  if (hireDemoEnabled()) return NextResponse.redirect(new URL('/portal/hire', req.url));
  if (code && isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next, req.url));
}
