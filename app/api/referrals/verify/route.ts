import type { NextRequest } from 'next/server';
import { getClientIp, getUserAgent } from '@/lib/logger';
import { createRateLimiter, handleRateLimit } from '@/lib/ratelimit';
import { checkCode, normalizeEmail, refDb, signIn } from '@/lib/referrals/auth';

const limiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 30 });

/** Checks the emailed code and signs the person in. */
export async function POST(request: NextRequest) {
  const limit = limiter(request, `ref-verify:${getClientIp(request.headers)}`);
  if (!limit.allowed) return handleRateLimit(limit.resetTime!);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = normalizeEmail(body.email);
  const db = await refDb();
  if (!(await checkCode(db, email, typeof body.code === 'string' ? body.code : ''))) {
    return Response.json({ error: 'That code didn’t work. Check it, or send a new one.' }, { status: 400 });
  }
  await signIn(db, { email, name: typeof body.name === 'string' ? body.name : '' }, 'email_code', getUserAgent(request.headers));
  return Response.json({ ok: true });
}
