import type { NextRequest } from 'next/server';
import { isDisposableEmail } from '@/app/lib/cta';
import { renderBrandEmail, sendBrandEmail } from '@/lib/brand-email';
import { getClientIp, logger } from '@/lib/logger';
import { createRateLimiter, handleRateLimit } from '@/lib/ratelimit';
import { createCode, dropCode, isEmail, normalizeEmail, refDb } from '@/lib/referrals/auth';

const limiter = createRateLimiter({ windowMs: 60 * 60 * 1000, maxRequests: 20 });

/** Emails a 6-digit sign-in code. */
export async function POST(request: NextRequest) {
  const limit = limiter(request, `ref-code:${getClientIp(request.headers)}`);
  if (!limit.allowed) return handleRateLimit(limit.resetTime!);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = normalizeEmail(body.email);
  if (!isEmail(email) || isDisposableEmail(email)) return Response.json({ error: 'Use an email you actually check.' }, { status: 400 });

  const db = await refDb();
  const made = await createCode(db, email);
  if ('error' in made) {
    // A quick second tap: the first code is already on its way.
    if (made.error === 'too_soon') return Response.json({ ok: true });
    return Response.json({ error: 'That’s a lot of codes. Try again in an hour, or call us.' }, { status: 429 });
  }
  // Local checks have no email set up, so the code is printed for the developer instead.
  if (process.env.NODE_ENV === 'development' && !process.env.RESEND_API_KEY) {
    console.log(`[referrals] sign-in code for ${email}: ${made.code}`);
    return Response.json({ ok: true });
  }
  try {
    const mail = renderBrandEmail({
      preheader: `${made.code} is your sign-in code. It works for 10 minutes.`,
      eyebrow: 'Referral program',
      title: made.code,
      body: 'That’s your sign-in code. Type it in where you left off. It works once, for 10 minutes.\n\nDidn’t ask for it? You can ignore this email.',
      footer: 'You got this because someone typed your email on the TAAM referral page.',
    });
    await sendBrandEmail({ to: email, subject: `${made.code} is your TAAM sign-in code`, ...mail, tag: 'referral_code', secret: true });
  } catch (error) {
    logger.error('Referral sign-in code not sent', error);
    await dropCode(db, email);
    return Response.json({ error: 'We couldn’t send the code. Try again in a minute.' }, { status: 502 });
  }
  return Response.json({ ok: true });
}
