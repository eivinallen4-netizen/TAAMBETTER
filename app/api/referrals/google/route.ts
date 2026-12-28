import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { GOOGLE_STATE_COOKIE, googleAuthUrl, googleConfigured, newState } from '@/lib/referrals/auth';
import { REFERRAL } from '@/lib/referrals/program';
import { SITE_URL } from '@/lib/site-url';

/** Starts "Continue with Google". */
export async function GET() {
  if (!googleConfigured()) return NextResponse.redirect(`${SITE_URL}${REFERRAL.paths.login}?problem=google`);
  const state = newState();
  (await cookies()).set(GOOGLE_STATE_COOKIE, state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/referrals/google', maxAge: 600 });
  return NextResponse.redirect(googleAuthUrl(state));
}
