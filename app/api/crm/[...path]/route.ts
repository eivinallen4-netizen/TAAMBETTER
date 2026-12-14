import { crm } from '@/crm';
import { BOOKED_METRIC, CANCELED_METRIC, klaviyoConfigured, reportBookingToKlaviyo, type SiteBooking } from '@/lib/klaviyo';

// The CRM's API: the staff screens, REST (v1), MCP, customer pages, webhooks and cron.
// 180s: drafting an e-sign document with Claude can take over a minute.
export const maxDuration = 180;

export const { GET, PATCH, PUT, DELETE } = crm.handlers;

type Context = Parameters<typeof crm.handlers.POST>[1];

const sitePublicUrl = (request: Request) => `${(process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, '')}/c`;

/**
 * Bookings made on the site's own booking pages (/c/meet/…, /c/book/…) are also reported to
 * Klaviyo, whose flow sends the follow-up. The CRM answers first; nothing here can fail a booking.
 */
export async function POST(request: Request, context: Context) {
  const { path = [] } = (await context.params) as { path?: string[] };
  const op = path[0] === 'public' ? path[1] : '';
  if (!klaviyoConfigured() || (op !== 'public_book' && op !== 'public_cancel_booking')) return crm.handlers.POST(request, context);

  const raw = await request.text();
  const again = (body: string, name: string) =>
    crm.handlers.POST(new Request(request.url.replace(/[^/]+$/, name), { method: 'POST', headers: request.headers, body }), {
      params: Promise.resolve({ path: ['public', name] }),
    } as Context);
  const response = await again(raw, op);
  if (!response.ok) return response;

  try {
    const input = JSON.parse(raw) as { sms_consent?: string; reschedule_token?: string; token?: string };
    if (op === 'public_book') {
      const result = (await response.clone().json()) as { booking?: SiteBooking; manage_token?: string };
      if (result.booking) {
        await reportBookingToKlaviyo(BOOKED_METRIC, result.booking, {
          manageUrl: result.manage_token ? `${sitePublicUrl(request)}/booking/${result.manage_token}` : '',
          rescheduled: Boolean(input.reschedule_token),
          smsConsent: Boolean(input.sms_consent && result.booking.phone),
        });
      }
    } else if (input.token) {
      // The cancel answer has no details, so read the booking back with the same private token.
      const found = await again(JSON.stringify({ token: input.token }), 'public_get_booking');
      const result = found.ok ? ((await found.json()) as { booking?: SiteBooking & { status?: string } }) : {};
      if (result.booking && result.booking.status !== 'confirmed') await reportBookingToKlaviyo(CANCELED_METRIC, result.booking);
    }
  } catch (error) {
    console.error('Klaviyo booking event failed', error);
  }
  return response;
}
