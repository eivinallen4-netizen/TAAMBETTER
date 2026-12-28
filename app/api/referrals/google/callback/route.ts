import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { getUserAgent, logger } from '@/lib/logger';
import { GOOGLE_STATE_COOKIE, googleProfile, refDb, signIn, statesMatch } from '@/lib/referrals/auth';
import { REFERRAL } from '@/lib/referrals/program';
import { SITE_URL } from '@/lib/site-url';

/** Google sends the person back here. */
export async function GET(request: NextRequest) {
  const jar = await cookies();
  const expected = jar.get(GOOGLE_STATE_COOKIE)?.value ?? '';
  jar.set(GOOGLE_STATE_COOKIE, '', { path: '/api/referrals/google', maxAge: 0 });
  const failed = () => NextResponse.redirect(`${SITE_URL}${REFERRAL.paths.login}?problem=google`);
  const params = request.nextUrl.searchParams;
  const code = params.get('code');
  if (!code || !statesMatch(expected, params.get('state') ?? '')) return failed();
  try {
    const profile = await googleProfile(code);
    if (!profile) return failed();
    await signIn(await refDb(), profile, 'google', getUserAgent(request.headers));
  } catch (error) {
    logger.error('Referral Google sign-in failed', error);
    return failed();
  }
  return NextResponse.redirect(`${SITE_URL}${REFERRAL.paths.dashboard}`);
}
