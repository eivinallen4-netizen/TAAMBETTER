// The referral program's rules, in one place. The public page, the referrer's dashboard, the admin
// screen and the commission math all read from here, so the promise and the payout always match.
// No server code in this file: the browser imports it too.

export const REFERRAL = {
  /** Month 1: 20% of the client's monthly retainer (or of a one-time project). */
  firstRateBp: 2000,
  /** Each month after that, while the client stays. */
  monthlyRateBp: 500,
  /** How many months pay the monthly rate, after month 1. */
  monthlyMonths: 4,
  /** We pay the referrer this many days after the client's payment comes in. */
  payAfterDays: 7,
  /** How long the browser remembers whose link someone came in on. */
  cookieDays: 90,
  /** The plan used in the public example, in cents. */
  exampleRetainerCents: 300_000,
  paths: { page: '/refer', login: '/refer/login', dashboard: '/refer/dashboard' },
} as const;

/** Never part of the amount the percentages are taken from. */
export const NOT_COUNTED = 'hosting, ad spend and software';

/** What a referrer can say their person needs. `service` is the contact form's value for the same thing. */
export const REFERRAL_PRODUCTS = [
  { value: 'video', label: 'Short videos', service: 'photo_video' },
  { value: 'social', label: 'Social media', service: 'social_media' },
  { value: 'ads', label: 'Google and Meta ads', service: 'marketing_mgmt' },
  { value: 'website', label: 'Website', service: 'website_dev' },
  { value: 'seo', label: 'Local SEO', service: 'marketing_mgmt' },
  { value: 'unsure', label: 'Not sure yet', service: '' },
] as const;

export const productLabel = (value: string) => REFERRAL_PRODUCTS.find((p) => p.value === value)?.label ?? value;

/** Keeps only products we know, once each, from anything (an array, a comma list, junk). */
export function cleanProducts(input: unknown): string[] {
  const raw = Array.isArray(input) ? input : typeof input === 'string' ? input.split(',') : [];
  return REFERRAL_PRODUCTS.map((p) => p.value as string).filter((v) => raw.includes(v));
}

export type DealType = 'monthly' | 'one_time';

/** Every referral ends up in one of these. "booked" is read from the CRM calendar, never typed in. */
export type ReferralStatus = 'new' | 'closed' | 'lost' | 'ended';
export type ReferralStage = 'new' | 'booked' | 'closed' | 'complete' | 'lost' | 'ended';

/** The same stages in the words a referrer sees. */
export const STAGE_LABELS: Record<ReferralStage, string> = {
  new: 'Sent to us',
  booked: 'Call booked',
  closed: 'Signed',
  complete: 'Fully paid',
  lost: 'Not this time',
  ended: 'Client left',
};

export const paymentCount = (type: DealType) => (type === 'one_time' ? 1 : 1 + REFERRAL.monthlyMonths);
export const rateFor = (month: number) => (month === 1 ? REFERRAL.firstRateBp : REFERRAL.monthlyRateBp);
export const commissionCents = (baseCents: number, month: number) => Math.round((baseCents * rateFor(month)) / 10_000);

/** What a client is worth to the person who sent them, if the client stays the whole way. */
export function fullPayoutCents(baseCents: number, type: DealType = 'monthly'): number {
  let total = 0;
  for (let m = 1; m <= paymentCount(type); m++) total += commissionCents(baseCents, m);
  return total;
}

export function stageOf(status: ReferralStatus, booked: boolean, type: DealType, paymentsIn: number): ReferralStage {
  if (status === 'lost' || status === 'ended') return status;
  if (status === 'closed') return paymentsIn >= paymentCount(type) ? 'complete' : 'closed';
  return booked ? 'booked' : 'new';
}

export function usd(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(cents / 100);
}

/** Adds whole days to a YYYY-MM-DD date. */
export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Adds whole months to a YYYY-MM-DD date. The 31st lands on the last day of a shorter month. */
export function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

/** Today in Las Vegas, as YYYY-MM-DD. */
export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);

export const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && addDays(v, 0) === v;

/** Reads a plain date, or a full timestamp as its Las Vegas day. */
export function prettyDay(day: string): string {
  const d = new Date(`${day.length > 10 ? today(new Date(day)) : day}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? day : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** What we tell people about paying them. Bank details are never typed into the site. */
export const PAYOUT_METHODS = [
  { value: 'direct_deposit', label: 'Direct deposit' },
  { value: 'cash', label: 'Cash' },
] as const;
export const payoutLabel = (v: string) => PAYOUT_METHODS.find((m) => m.value === v)?.label ?? '';

/** Readable by the page (holds no secret), so the top bar can say "Your referrals" without a request. */
export const SIGNED_IN_HINT = 'taam_ref_in';
