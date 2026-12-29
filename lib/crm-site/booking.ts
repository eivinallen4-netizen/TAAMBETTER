import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { crm } from '@/crm';
import { BOOKING_PATH } from '@/lib/brand-email';
import { bookingLinkFor } from './leads';

// Ties the website's forms to the booking calendar. Any form that saves a lead remembers, in this
// browser, which CRM record it became. Every calendar on the site reads that, so nobody types
// their name, email or phone twice. Only masked hints ever go back to the page.

const PERSON_COOKIE = 'taam_person';
const BOOKED_COOKIE = 'taam_booked';
const PERSON_DAYS = 30;
export const DEFAULT_SLUG = BOOKING_PATH.split('/').pop()!;
const TOKEN_RE = /^[A-Za-z0-9_-]{10,200}$/;

/** What a calendar may show about who is booking: their name and masked hints. */
export interface KnownPerson {
  name: string;
  email: string;
  phone: string;
}

const str = (v: unknown) => (v == null ? '' : String(v));

function sign(value: string): string {
  const secret = process.env.CRM_SESSION_SECRET ?? process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('CRM_SESSION_SECRET must be set to at least 32 characters');
  return createHmac('sha256', secret).update(`taam-booking:person:${value}`).digest('base64url');
}

const cookieBase = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' });

interface Remembered {
  id: string;
  name: string;
  email: string;
  phone: string;
}

/**
 * Call after a form saves its lead, with what they typed. Only their own words are remembered, never
 * what the CRM has on that lead, so sending a form with someone else's email shows nothing about them.
 * Never throws: the lead matters more than the shortcut.
 */
export async function rememberPerson(clientId: string, typed: { name?: string; email?: string; phone?: string }): Promise<void> {
  if (!clientId) return;
  try {
    const before = await remembered();
    const same = before?.id === clientId ? before : null;
    const pick = (key: 'name' | 'email' | 'phone') => (typed[key]?.trim() || same?.[key] || '').slice(0, 200);
    const person: Remembered = { id: clientId, name: pick('name'), email: pick('email'), phone: pick('phone') };
    const body = Buffer.from(JSON.stringify(person)).toString('base64url');
    (await cookies()).set(PERSON_COOKIE, `${body}.${sign(body)}`, { ...cookieBase(), maxAge: PERSON_DAYS * 86_400 });
  } catch (error) {
    console.error('Could not remember the person for booking', error);
  }
}

async function remembered(): Promise<Remembered | null> {
  const [body = '', signature = ''] = ((await cookies()).get(PERSON_COOKIE)?.value ?? '').split('.');
  if (!body || !signature) return null;
  const given = Buffer.from(signature);
  const right = Buffer.from(sign(body));
  if (given.length !== right.length || !timingSafeEqual(given, right)) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString()) as Remembered;
  } catch {
    return null;
  }
}

const maskEmail = (email: string) => {
  const [user, domain] = email.split('@');
  return user && domain ? `${user.slice(0, Math.min(2, user.length - 1) || 1)}•••@${domain}` : '';
};
const maskPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 4 ? `••• ${digits.slice(-4)}` : '';
};

/** The person this browser already told us about, for a calendar on any page. */
export async function rememberedPerson(): Promise<KnownPerson | null> {
  const p = await remembered();
  return p?.email ? { name: p.name, email: maskEmail(p.email), phone: maskPhone(p.phone) } : null;
}

/** The phone number this browser gave us along with a proven email address, to fill in an account. */
export async function rememberedPhone(email: string): Promise<string> {
  const p = await remembered();
  return p && p.email.toLowerCase() === email.toLowerCase() ? p.phone : '';
}

/** What the remembered person typed, plus a private link to their lead, made only when they actually book. */
export async function rememberedForBooking(): Promise<{ name: string; email: string; phone: string; link_token?: string } | null> {
  const p = await remembered();
  if (!p?.email) return null;
  const typed = { name: p.name, email: p.email, phone: p.phone };
  try {
    const { db } = await crm.context();
    const found = await db.execute({ sql: 'SELECT company_name FROM crm_clients WHERE id = ? AND archived_at IS NULL', args: [p.id] });
    if (!found.rows[0]) return typed;
    const name = p.name || p.email;
    return { ...typed, link_token: await bookingLinkFor({ id: p.id, name, businessName: str(found.rows[0].company_name) || name }) };
  } catch (error) {
    // Without the link the CRM still finds their lead by email.
    console.error('Booking link not made for a known person', error);
    return typed;
  }
}

export interface LinkInfo {
  token: string;
  slug: string;
  first_name: string;
  business_name: string;
  title: string;
  booked: boolean;
  call_start: string | null;
  known: KnownPerson;
}

/** Who a private booking link is for. Null when it is not a real link. Does not count as an open. */
export async function linkInfo(token: string): Promise<LinkInfo | null> {
  if (!TOKEN_RE.test(token)) return null;
  const data = (await publicOp('public_get_appointment', { token, preview: true })) as {
    appointment: Omit<LinkInfo, 'token' | 'slug' | 'known'> & { known?: { name: string; email_hint: string; phone_hint: string } };
    booking_page?: string | null;
  } | null;
  if (!data) return null;
  const a = data.appointment;
  return {
    token,
    slug: data.booking_page || DEFAULT_SLUG,
    first_name: a.first_name,
    business_name: a.business_name,
    title: a.title ?? '',
    booked: a.booked,
    call_start: a.call_start,
    known: { name: a.known?.name ?? '', email: a.known?.email_hint ?? '', phone: a.known?.phone_hint ?? '' },
  };
}

export interface BookingInfo {
  state: 'upcoming' | 'past' | 'cancelled';
  start_at: string;
  where: string;
  slug: string;
  can_move: boolean;
  moved_to: string;
  person: KnownPerson;
}

/** A booking, from its private "change or cancel" link. */
export async function bookingInfo(token: string): Promise<BookingInfo | null> {
  if (!TOKEN_RE.test(token)) return null;
  const data = (await publicOp('public_get_booking', { token })) as {
    booking: { page_slug: string; start_at: string; end_at: string; status: string; where: string; name: string; email: string; phone: string };
    page_active: boolean;
    moved_to: string | null;
  } | null;
  if (!data) return null;
  const b = data.booking;
  return {
    state: b.status === 'cancelled' ? 'cancelled' : Date.parse(b.end_at) > Date.now() ? 'upcoming' : 'past',
    start_at: b.start_at,
    where: b.where,
    slug: b.page_slug,
    can_move: data.page_active,
    moved_to: data.moved_to ?? '',
    person: { name: b.name, email: maskEmail(b.email), phone: maskPhone(b.phone) },
  };
}

/** Runs one of the CRM's public operations from the server. Null when the CRM says no. */
export async function publicOp(name: string, input: object): Promise<unknown> {
  const request = new Request(`http://localhost/api/crm/public/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
  const response = await crm.handlers.POST(request, { params: Promise.resolve({ path: ['public', name] }) } as Parameters<typeof crm.handlers.POST>[1]);
  return response.ok ? response.json() : null;
}

/** Remembers the booking until the call is over, so this browser is shown its time, not an empty calendar. */
export async function rememberBooking(manageToken: string, endAt: string): Promise<void> {
  const seconds = Math.floor((Date.parse(endAt) - Date.now()) / 1000);
  if (!TOKEN_RE.test(manageToken) || !(seconds > 0)) return;
  (await cookies()).set(BOOKED_COOKIE, manageToken, { ...cookieBase(), maxAge: seconds });
}

export interface UpcomingCall {
  manage_token: string;
  start_at: string;
}

/** The call this browser booked, while it is still ahead. */
export async function bookedHere(): Promise<UpcomingCall | null> {
  const token = (await cookies()).get(BOOKED_COOKIE)?.value ?? '';
  return token && TOKEN_RE.test(token) ? upcoming('manage_token = ?', [token]) : null;
}

/** The next call for a proven email address (a signed-in account). */
export const upcomingCallFor = (email: string) => (email ? upcoming('lower(email) = ?', [email.toLowerCase()]) : Promise.resolve(null));

async function upcoming(where: string, args: string[]): Promise<UpcomingCall | null> {
  const { db } = await crm.context();
  const found = await db.execute({
    sql: `SELECT manage_token, start_at FROM crm_bookings WHERE ${where} AND status = 'confirmed' AND end_at > ? ORDER BY start_at LIMIT 1`,
    args: [...args, new Date().toISOString()],
  });
  const r = found.rows[0];
  return r ? { manage_token: str(r.manage_token), start_at: str(r.start_at) } : null;
}
