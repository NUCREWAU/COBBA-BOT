import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { hireDemoEnabled, safePortalNext } from '@/lib/hire/demo-flag';
import { CANDIDATE_PORTAL_BLOCK } from '@/lib/auth/landing';
import { clearSessionClockCookies, writeSessionClock } from '@/lib/auth/session-cookies';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const next = safePortalNext(req.nextUrl.searchParams.get('next'));
  if (hireDemoEnabled()) return NextResponse.redirect(new URL('/portal/setup', req.url));
  if (code && isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (profile?.role === 'candidate') {
        await supabase.auth.signOut();
        return clearSessionClockCookies(NextResponse.redirect(new URL(CANDIDATE_PORTAL_BLOCK, req.url)));
      }
      const now = Date.now();
      return writeSessionClock(NextResponse.redirect(new URL(next, req.url)), now, now);
    }
  }
  return NextResponse.redirect(new URL(next, req.url));
}
