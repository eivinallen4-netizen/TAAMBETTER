import type { NextRequest } from 'next/server';
import { isDisposableEmail, isPlausiblePhone, MIN_HUMAN_FILL_MS } from '@/app/lib/cta';
import { smsConsentRecord } from '@/app/lib/legal';
import { bookingLinkFor, saveWebsiteLead } from '@/lib/crm-site/leads';
import { rememberPerson } from '@/lib/crm-site/booking';
import { getClientIp, logger } from '@/lib/logger';
import { createRateLimiter, handleRateLimit } from '@/lib/ratelimit';
import { isEmail, normalizeEmail } from '@/lib/referrals/auth';
import { looksLikeBot } from '@/lib/spam';
import { cleanProducts, productLabel, REFERRAL_PRODUCTS } from '@/lib/referrals/program';
import { attachReferral, findLink } from '@/lib/referrals/store';

const limiter = createRateLimiter({ windowMs: 60 * 60 * 1000, maxRequests: 10 });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** The short form on a referral link: saves the lead in the CRM, credits the referrer, returns a booking link. */
export async function POST(request: NextRequest) {
  const limit = limiter(request, `ref-submit:${getClientIp(request.headers)}`);
  if (!limit.allowed) return handleRateLimit(limit.resetTime!);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const bot = looksLikeBot(body.company_fax, body.elapsed_ms, MIN_HUMAN_FILL_MS / 2);
  if (bot) {
    logger.warn('Referral form stopped by the spam check', { trap: Boolean(body.company_fax), elapsedMs: body.elapsed_ms });
    return bot;
  }

  const name = text(body.name, 200);
  const businessName = text(body.business_name, 200);
  const email = normalizeEmail(body.email);
  const phone = text(body.phone, 40);
  if (!name || !businessName) return Response.json({ error: 'We need your name and your business name.' }, { status: 400 });
  if (!isEmail(email) || isDisposableEmail(email)) return Response.json({ error: 'Use an email you actually check.' }, { status: 400 });
  if (!isPlausiblePhone(phone)) return Response.json({ error: 'We need a real phone number to call you.' }, { status: 400 });

  const code = text(body.code, 40);
  const link = await findLink(code);
  const products = cleanProducts(body.products);
  const services = [...new Set(REFERRAL_PRODUCTS.filter((p) => products.includes(p.value) && p.service).map((p) => p.service as string))];
  const page = `/r/${link?.code ?? ''}`;
  const from = link ? `Referred by ${link.account.name || link.account.email}.` : '';
  const wants = products.length ? `Interested in: ${products.map(productLabel).join(', ')}.` : '';

  let lead: { id: string; created: boolean };
  try {
    lead = await saveWebsiteLead(
      {
        name,
        email,
        phone,
        business_name: businessName,
        services_interested: services,
        message: [from, wants, text(body.message, 1500)].filter(Boolean).join('\n'),
        source_page: page,
        sms_consent: body.sms_consent === true ? smsConsentRecord(page) : '',
      },
      'Referral'
    );
  } catch (error) {
    logger.error('Referral lead not saved', error);
    return Response.json({ error: 'Something went wrong sending that. Mind trying again?' }, { status: 500 });
  }

  await rememberPerson(lead.id, { name, email, phone });

  let bookingUrl: string | undefined;
  try {
    bookingUrl = `/c/book/${await bookingLinkFor({ id: lead.id, name, businessName })}`;
  } catch (error) {
    logger.warn('Referral booking link not made', { error: error instanceof Error ? error.message : String(error) });
  }
  await attachReferral({ name, businessName, email, phone, products, clientId: lead.id, newLead: lead.created, bookingUrl, source: 'referral_link' }, link?.code);
  return Response.json({ ok: true, booking_url: bookingUrl });
}
