import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { getClientIp } from '@/lib/logger';
import { createRateLimiter } from '@/lib/ratelimit';
import { REFERRAL } from '@/lib/referrals/program';
import { countClick, findLink, REF_COOKIE } from '@/lib/referrals/store';

const limiter = createRateLimiter({ windowMs: 60 * 60 * 1000, maxRequests: 60 });

/**
 * A real browser opened a referral link: count it once and remember whose link it was, so the
 * person still gets credit if the visitor looks around and uses another form later. Called from the
 * page itself, so link previews and crawlers don't count.
 */
export async function POST(request: NextRequest) {
  if (!limiter(request, `ref-visit:${getClientIp(request.headers)}`).allowed) return Response.json({ ok: true });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const link = await findLink(typeof body.code === 'string' ? body.code : '');
  if (!link) return Response.json({ ok: false }, { status: 404 });
  const jar = await cookies();
  if (jar.get(REF_COOKIE)?.value !== link.code) await countClick(link.id);
  jar.set(REF_COOKIE, link.code, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: REFERRAL.cookieDays * 86_400 });
  return Response.json({ ok: true });
}
