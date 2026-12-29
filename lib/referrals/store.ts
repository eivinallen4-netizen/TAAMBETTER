import { randomInt, randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import type { OpContext } from '@taam/crm/server';
import { logger } from '@/lib/logger';
import { refDb, type Account } from './auth';
import { cleanProducts, fullPayoutCents, paymentCount, stageOf, type DealType, type ReferralStage, type ReferralStatus } from './program';

// Links, clicks and referrals. Every website form calls attachReferral() after it saves, so a
// business counts for the person who sent it no matter which form it fills in.

type Db = OpContext['db'];
type Row = Record<string, unknown>;

/** Which link this browser came in on. */
export const REF_COOKIE = 'taam_ref';
const CODE_RE = /^[a-z0-9]{4,40}$/;
const now = () => new Date().toISOString();
const str = (v: unknown) => (v == null ? '' : String(v));
export const phoneDigits = (phone: string) => phone.replace(/\D/g, '').slice(-10);
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';

/** True when the CRM calendar has a live call for this lead. */
export const BOOKED_SQL = `EXISTS (SELECT 1 FROM crm_bookings b WHERE b.client_id = r.client_id AND r.client_id <> '' AND b.status <> 'cancelled' AND b.cancelled_at IS NULL)`;

export interface RefLink {
  id: string;
  code: string;
  label: string;
  products: string[];
  clicks: number;
  referrals: number;
}

const toLink = (r: Row): RefLink => ({
  id: str(r.id),
  code: str(r.code),
  label: str(r.label),
  products: cleanProducts(str(r.products)),
  clicks: Number(r.clicks ?? 0),
  referrals: Number(r.referrals ?? 0),
});

const MAX_LINKS = 500;

/** A link like /r/theo4821 for whoever they name: the same name gets the same link. Null when the person already has the most links allowed. */
export async function createLink(db: Db, account: Account, label: string): Promise<RefLink | null> {
  const same = label ? await db.execute({ sql: 'SELECT * FROM taam_ref_links WHERE account_id = ? AND lower(label) = lower(?) ORDER BY created_at DESC LIMIT 1', args: [account.id, label] }) : null;
  if (same?.rows[0]) return toLink(same.rows[0] as unknown as Row);
  const count = await db.execute({ sql: 'SELECT COUNT(*) AS n FROM taam_ref_links WHERE account_id = ?', args: [account.id] });
  if (Number(count.rows[0]?.n) >= MAX_LINKS) return null;
  const stem = firstName(account.name).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'taam';
  for (let i = 0; i < 6; i++) {
    const id = randomUUID();
    const code = `${stem}${randomInt(1000, 1_000_000)}`;
    const made = await db.execute({
      sql: 'INSERT OR IGNORE INTO taam_ref_links (id, account_id, code, label, products, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      args: [id, account.id, code, label, '', now()],
    });
    if (made.rowsAffected) return { id, code, label, products: [], clicks: 0, referrals: 0 };
  }
  throw new Error('Could not make a referral link');
}

/** A live link and who it belongs to. Null for unknown codes and for paused people. */
export async function findLink(code: string): Promise<{ id: string; code: string; label: string; referrals: number; products: string[]; account: Pick<Account, 'id' | 'email' | 'name' | 'phone'> } | null> {
  if (!CODE_RE.test(code)) return null;
  const found = await (await refDb()).execute({
    sql: `SELECT l.id, l.code, l.label, l.products, (SELECT COUNT(*) FROM taam_referrals r WHERE r.link_id = l.id) AS referrals, a.id AS account_id, a.email, a.name, a.phone
          FROM taam_ref_links l JOIN taam_ref_accounts a ON a.id = l.account_id WHERE l.code = ? AND a.status = 'active'`,
    args: [code],
  });
  const r = found.rows[0];
  if (!r) return null;
  return {
    id: str(r.id),
    code: str(r.code),
    label: str(r.label),
    referrals: Number(r.referrals ?? 0),
    products: cleanProducts(str(r.products)),
    account: { id: str(r.account_id), email: str(r.email), name: str(r.name), phone: str(r.phone) },
  };
}

export async function countClick(linkId: string): Promise<void> {
  await (await refDb()).execute({ sql: 'UPDATE taam_ref_links SET clicks = clicks + 1, last_clicked_at = ? WHERE id = ?', args: [now(), linkId] });
}

export interface ReferredPerson {
  name: string;
  businessName: string;
  email?: string;
  phone?: string;
  products?: string[];
  /** The CRM lead this became, when the form makes one. */
  clientId?: string;
  /** False when the CRM already knew this email before the form was sent. */
  newLead?: boolean;
  bookingUrl?: string;
  source: 'referral_link' | 'contact_form' | 'free_videos';
}

/**
 * Credits a form submission to whoever sent the person: the link in `code`, or the one this
 * browser remembers. The first referral of a business wins; sending the form again only fills in
 * what was missing. Never throws: a referral problem must not lose the lead itself.
 */
export async function attachReferral(person: ReferredPerson, code?: string): Promise<boolean> {
  try {
    const refCode = code || (await cookies()).get(REF_COOKIE)?.value || '';
    const link = refCode ? await findLink(refCode) : null;
    if (!link) return false;
    const db = await refDb();
    const email = (person.email ?? '').trim().toLowerCase();
    const digits = phoneDigits(person.phone ?? '');
    const products = (person.products ?? []).join(',');
    const clientId = person.clientId ?? '';

    const existing = await db.execute({
      sql: `SELECT id FROM taam_referrals WHERE (? <> '' AND client_id = ?) OR (? <> '' AND email = ?) OR (length(?) = 10 AND phone_digits = ?) ORDER BY created_at LIMIT 1`,
      args: [clientId, clientId, email, email, digits, digits],
    });
    if (existing.rows[0]) {
      const fill = (col: string) => `${col} = CASE WHEN ? <> '' THEN ? ELSE ${col} END`;
      const values = [person.name, person.businessName, email, digits, products, clientId, person.bookingUrl ?? ''];
      await db.execute({
        sql: `UPDATE taam_referrals SET ${['name', 'business_name', 'email', 'phone_digits', 'products', 'client_id', 'booking_url'].map(fill).join(', ')}, updated_at = ? WHERE id = ?`,
        args: [...values.flatMap((v) => [v, v]), now(), String(existing.rows[0].id)],
      });
      return true;
    }

    // Flags are for the team to judge in the admin; nothing is rejected on its own.
    const self = (email && email === link.account.email) || (digits.length === 10 && digits === phoneDigits(link.account.phone));
    const flag = self ? 'self' : person.newLead === false ? 'known' : '';
    await db.execute({
      sql: `INSERT INTO taam_referrals (id, account_id, link_id, client_id, name, business_name, email, phone_digits, products, source, flag, booking_url, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [randomUUID(), link.account.id, link.id, clientId, person.name, person.businessName, email, digits, products, person.source, flag, person.bookingUrl ?? '', now(), now()],
    });
    return true;
  } catch (error) {
    logger.error('Referral was not recorded', error);
    return false;
  }
}

// ---------- The referrer's dashboard ----------

export interface DashboardReferral {
  id: string;
  who: string;
  stage: ReferralStage;
  products: string[];
  created_at: string;
  payments_in: number;
  payments_total: number;
  earned_cents: number;
  paid_cents: number;
  /** What it adds up to if the client stays (or had stayed) the whole way. 0 until they sign. */
  full_cents: number;
}

export interface Dashboard {
  links: RefLink[];
  referrals: DashboardReferral[];
  upcoming: { id: string; who: string; amount_cents: number; due_on: string }[];
  totals: { earned_cents: number; paid_cents: number; owed_cents: number };
  /** Their own request, when someone referred them. */
  own: { business_name: string; booked: boolean; booking_url: string } | null;
}

export async function loadDashboard(account: Account): Promise<Dashboard> {
  const db = await refDb();
  const [links, referrals, commissions, own] = await Promise.all([
    db.execute({
      sql: `SELECT l.*, (SELECT COUNT(*) FROM taam_referrals r WHERE r.link_id = l.id) AS referrals FROM taam_ref_links l WHERE l.account_id = ? ORDER BY l.created_at DESC`,
      args: [account.id],
    }),
    db.execute({ sql: `SELECT r.*, ${BOOKED_SQL} AS booked FROM taam_referrals r WHERE r.account_id = ? ORDER BY r.created_at DESC LIMIT 200`, args: [account.id] }),
    db.execute({ sql: 'SELECT * FROM taam_ref_commissions WHERE account_id = ? ORDER BY due_on', args: [account.id] }),
    db.execute({ sql: `SELECT r.business_name, r.booking_url, ${BOOKED_SQL} AS booked FROM taam_referrals r WHERE r.email = ? AND r.email <> '' ORDER BY r.created_at LIMIT 1`, args: [account.email] }),
  ]);
  const sum = (rows: Row[], keep: (r: Row) => boolean) => rows.filter(keep).reduce((t, r) => t + Number(r.amount_cents), 0);
  const all = commissions.rows as unknown as Row[];
  const whoById = new Map<string, string>();
  const list = (referrals.rows as unknown as Row[]).map((r): DashboardReferral => {
    const mine = all.filter((c) => c.referral_id === r.id);
    const type = str(r.deal_type) as DealType;
    const who = str(r.business_name) || firstName(str(r.name)) || 'New referral';
    whoById.set(str(r.id), who);
    return {
      id: str(r.id),
      who,
      stage: stageOf(str(r.status) as ReferralStatus, Boolean(Number(r.booked)), type, mine.length),
      products: cleanProducts(str(r.products)),
      created_at: str(r.created_at),
      payments_in: mine.length,
      payments_total: paymentCount(type),
      earned_cents: sum(mine, () => true),
      paid_cents: sum(mine, (c) => Boolean(c.paid_on)),
      full_cents: r.status === 'closed' || r.status === 'ended' ? fullPayoutCents(Number(r.base_cents), type) : 0,
    };
  });
  const earned = sum(all, () => true);
  const paid = sum(all, (c) => Boolean(c.paid_on));
  const mineRow = own.rows[0];
  return {
    links: (links.rows as unknown as Row[]).map(toLink),
    referrals: list,
    upcoming: all.filter((c) => !c.paid_on).map((c) => ({ id: str(c.id), who: whoById.get(str(c.referral_id)) ?? '', amount_cents: Number(c.amount_cents), due_on: str(c.due_on) })),
    totals: { earned_cents: earned, paid_cents: paid, owed_cents: earned - paid },
    own: mineRow ? { business_name: str(mineRow.business_name), booked: Boolean(Number(mineRow.booked)), booking_url: str(mineRow.booking_url) } : null,
  };
}

