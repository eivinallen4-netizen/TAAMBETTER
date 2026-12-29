import { cookies } from 'next/headers';
import { type NextRequest } from 'next/server';
import { POST as crmPost } from '@/app/api/crm/[...path]/route';
import { rememberBooking, rememberedForBooking, rememberPerson } from '@/lib/crm-site/booking';
import { bookingLinkFor, saveWebsiteLead } from '@/lib/crm-site/leads';
import { getClientIp, logger } from '@/lib/logger';
import { createRateLimiter, handleRateLimit } from '@/lib/ratelimit';
import { isEmail } from '@/lib/referrals/auth';
import { attachReferral, findLink, REF_COOKIE } from '@/lib/referrals/store';

const limiter = createRateLimiter({ windowMs: 60 * 60 * 1000, maxRequests: 20 });
const FIELDS = ['slug', 'start', 'name', 'email', 'phone', 'notes', 'answers', 'time_zone', 'link_token', 'reschedule_token', 'website'] as const;

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/**
 * Someone who came in on a referral link: saves them as a lead and credits whoever sent them. Returns
 * the private link that books the call on that lead, or nothing when nobody sent them. Never throws:
 * the call gets booked either way.
 */
async function creditReferral(input: Record<string, unknown>, typedCode: string): Promise<string | undefined> {
  try {
    const link = await findLink(typedCode || (await cookies()).get(REF_COOKIE)?.value || '');
    const [name, email, phone] = [text(input.name), text(input.email).toLowerCase(), text(input.phone)];
    if (!link || !name || !isEmail(email)) return undefined;
    // The name the referrer gave belongs to the first person who books on the link.
    const business = link.referrals === 0 ? link.label : '';
    const by = link.account.name || link.account.email;
    const lead = await saveWebsiteLead(
      { name, email, phone, message: `Referred by ${by}${business ? ` as “${business}”` : ''}.`, source_page: `/r/${link.code}` },
      'Referral'
    );
    await rememberPerson(lead.id, { name, email, phone });
    const token = text(input.link_token) || (await bookingLinkFor({ id: lead.id, name, businessName: business || name }));
    await attachReferral({ name, businessName: business, email, phone, products: link.products, clientId: lead.id, newLead: lead.created, bookingUrl: `/c/book/${token}`, source: 'referral_link' }, link.code);
    return token;
  } catch (error) {
    logger.error('Referral not credited on a booking', error);
    return undefined;
  }
}

/**
 * Books a time from any calendar on the site. The CRM does the booking, the emails and the reminders
 * (through the same route as its own pages). This adds one thing: someone who already filled in a
 * form here is booked on their own CRM record, with the details they already gave.
 */
export async function POST(request: NextRequest) {
  const limit = limiter(request, `booking:${getClientIp(request.headers)}`);
  if (!limit.allowed) return handleRateLimit(limit.resetTime!);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const input: Record<string, unknown> = {};
  for (const key of FIELDS) if (body[key] !== undefined && body[key] !== '') input[key] = body[key];

  const ownLink = Boolean(input.link_token || input.reschedule_token);
  if (body.remembered === true && !input.link_token && !input.reschedule_token) {
    const known = await rememberedForBooking();
    for (const [key, value] of Object.entries(known ?? {})) if (value && !input[key]) input[key] = value;
  }

  if (!ownLink && !input.website) {
    const token = await creditReferral(input, text(body.ref_code));
    if (token) input.link_token = token;
  }

  const headers = new Headers(request.headers);
  headers.delete('content-length');
  const response = await crmPost(
    new Request(new URL('/api/crm/public/public_book', request.url), { method: 'POST', headers, body: JSON.stringify(input) }),
    { params: Promise.resolve({ path: ['public', 'public_book'] }) } as Parameters<typeof crmPost>[1]
  );
  const result = (await response.json().catch(() => ({}))) as { booking?: { start_at: string; end_at: string; where: string; page_name: string }; manage_token?: string };
  if (!response.ok || !result.booking || !result.manage_token) return Response.json(result, { status: response.status });
  await rememberBooking(result.manage_token, result.booking.end_at);
  // The page gets only what it shows: an email or number filled in from the CRM stays there.
  const { start_at, end_at, where, page_name } = result.booking;
  return Response.json({ booking: { start_at, end_at, where, page_name }, manage_token: result.manage_token });
}
