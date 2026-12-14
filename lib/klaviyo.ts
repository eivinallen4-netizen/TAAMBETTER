// Klaviyo (https://developers.klaviyo.com). KLAVIYO_API_KEY is a private key (pk_…) with
// write access to Events, Profiles and Subscriptions. The site only reports what happened ("Booked Call",
// "Canceled Call"); the follow-up text or email itself is a Klaviyo flow triggered by that metric.

const API = 'https://a.klaviyo.com/api';
const REVISION = '2025-10-15';

export const BOOKED_METRIC = 'Booked Call';
export const CANCELED_METRIC = 'Canceled Call';

export function klaviyoConfigured(): boolean {
  return Boolean((process.env.KLAVIYO_API_KEY || '').trim());
}

/** US numbers typed any way become +1XXXXXXXXXX; anything already in +country form is kept. */
export function toE164(phone: string): string {
  const raw = (phone || '').trim();
  const digits = raw.replace(/\D/g, '');
  if (raw.startsWith('+') && digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return '';
}

export interface BookingEvent {
  metric: string;
  email?: string;
  phone?: string;
  name?: string;
  /** Stops Klaviyo counting the same booking twice. */
  uniqueId?: string;
  properties?: Record<string, unknown>;
}

/** Records one event on the person's Klaviyo profile (made if new). Needs an email or a phone. */
export async function trackKlaviyoEvent(event: BookingEvent): Promise<void> {
  const key = (process.env.KLAVIYO_API_KEY || '').trim();
  if (!key) throw new Error('KLAVIYO_API_KEY is not set');
  const email = (event.email || '').trim().toLowerCase();
  const phone = toE164(event.phone || '');
  if (!email && !phone) throw new Error('A Klaviyo event needs an email or a phone number');
  const [first, ...rest] = (event.name || '').trim().split(/\s+/).filter(Boolean);

  const res = await fetch(`${API}/events`, {
    method: 'POST',
    headers: {
      Authorization: `Klaviyo-API-Key ${key}`,
      revision: REVISION,
      accept: 'application/vnd.api+json',
      'content-type': 'application/vnd.api+json',
    },
    body: JSON.stringify({
      data: {
        type: 'event',
        attributes: {
          properties: event.properties ?? {},
          ...(event.uniqueId ? { unique_id: event.uniqueId } : {}),
          metric: { data: { type: 'metric', attributes: { name: event.metric } } },
          profile: {
            data: {
              type: 'profile',
              attributes: {
                ...(email ? { email } : {}),
                ...(phone ? { phone_number: phone } : {}),
                ...(first ? { first_name: first } : {}),
                ...(rest.length ? { last_name: rest.join(' ') } : {}),
              },
            },
          },
        },
      },
    }),
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Klaviyo ${res.status}: ${text.slice(0, 300)}`);
  }
}

/**
 * Marks a profile as opted in to texts. Only call it when the person ticked the text message
 * opt-in on the booking page: Klaviyo will not text a number without this.
 */
export async function subscribeKlaviyoSms(person: { email?: string; phone: string }): Promise<void> {
  const key = (process.env.KLAVIYO_API_KEY || '').trim();
  const phone = toE164(person.phone);
  if (!key || !phone) return;
  const email = (person.email || '').trim().toLowerCase();
  const res = await fetch(`${API}/profile-subscription-bulk-create-jobs`, {
    method: 'POST',
    headers: {
      Authorization: `Klaviyo-API-Key ${key}`,
      revision: REVISION,
      accept: 'application/vnd.api+json',
      'content-type': 'application/vnd.api+json',
    },
    body: JSON.stringify({
      data: {
        type: 'profile-subscription-bulk-create-job',
        attributes: {
          custom_source: 'TAAM booking page',
          profiles: {
            data: [
              {
                type: 'profile',
                attributes: {
                  phone_number: phone,
                  ...(email ? { email } : {}),
                  subscriptions: { sms: { marketing: { consent: 'SUBSCRIBED' }, transactional: { consent: 'SUBSCRIBED' } } },
                },
              },
            ],
          },
        },
      },
    }),
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Klaviyo ${res.status}: ${text.slice(0, 300)}`);
  }
}

/** What the CRM's booking pages hand back for a booking (public_book, public_get_booking). */
export interface SiteBooking {
  page_name?: string;
  host_name?: string;
  start_at?: string;
  end_at?: string;
  name?: string;
  email?: string;
  phone?: string;
  where?: string;
}

/** Reports a booking made (or cancelled) on the site's own booking pages to Klaviyo. */
export async function reportBookingToKlaviyo(
  metric: string,
  booking: SiteBooking,
  extra: { manageUrl?: string; rescheduled?: boolean; smsConsent?: boolean } = {}
): Promise<void> {
  if (!booking.email && !toE164(booking.phone || '')) return;
  if (extra.smsConsent && booking.phone) {
    // First, so the profile can be texted by the time the flow runs.
    await subscribeKlaviyoSms({ email: booking.email, phone: booking.phone }).catch((error) => console.error('Klaviyo text opt-in failed', error));
  }
  const start = booking.start_at;
  await trackKlaviyoEvent({
    metric,
    email: booking.email,
    phone: booking.phone,
    name: booking.name,
    uniqueId: start ? `${metric}:${booking.email || booking.phone}:${start}` : undefined,
    properties: {
      call_name: booking.page_name ?? '',
      host_name: booking.host_name ?? '',
      call_start: start ?? '',
      call_end: booking.end_at ?? '',
      call_time_pacific: start
        ? new Date(start).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })
        : '',
      where: booking.where ?? '',
      // The person's private page to move or cancel the call.
      manage_url: extra.manageUrl ?? '',
      rescheduled: Boolean(extra.rescheduled),
      sms_consent: Boolean(extra.smsConsent),
    },
  });
}

/** The metric the CRM's text messages are sent as. A Klaviyo flow on it sends `{{ event.text }}` by SMS. */
export const CRM_TEXT_METRIC = 'CRM Text';

/**
 * Sends one CRM text message (booking confirmations, reminders, booking links) through Klaviyo:
 * the number is marked as agreeing to transactional texts (people are told on the booking page that
 * reminders come by text), then a "CRM Text" event carries the message for the Klaviyo SMS flow.
 */
export async function sendKlaviyoText(message: { to: string; toName: string; text: string; kind: string; url: string; entityId: string }): Promise<{ id: string }> {
  const key = (process.env.KLAVIYO_API_KEY || '').trim();
  if (!key) throw new Error('KLAVIYO_API_KEY is not set');
  const phone = toE164(message.to);
  if (!phone) throw new Error('Not a valid mobile number');
  const res = await fetch(`${API}/profile-subscription-bulk-create-jobs`, {
    method: 'POST',
    headers: { Authorization: `Klaviyo-API-Key ${key}`, revision: REVISION, accept: 'application/vnd.api+json', 'content-type': 'application/vnd.api+json' },
    body: JSON.stringify({
      data: {
        type: 'profile-subscription-bulk-create-job',
        attributes: {
          custom_source: 'TAAM CRM appointment texts',
          profiles: { data: [{ type: 'profile', attributes: { phone_number: phone, subscriptions: { sms: { transactional: { consent: 'SUBSCRIBED' } } } } }] },
        },
      },
    }),
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Klaviyo ${res.status}: ${text.slice(0, 300)}`);
  }
  const uniqueId = `${message.kind}:${message.entityId || phone}:${Date.now()}`;
  await trackKlaviyoEvent({
    metric: CRM_TEXT_METRIC,
    phone,
    name: message.toName,
    uniqueId,
    properties: { text: message.text, kind: message.kind, url: message.url },
  });
  return { id: uniqueId };
}
