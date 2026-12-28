import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { defineModule, defineOp, OpError, type OpContext } from '@taam/crm/server';
import {
  addDays,
  addMonths,
  cleanProducts,
  commissionCents,
  fullPayoutCents,
  isDay,
  NOT_COUNTED,
  paymentCount,
  rateFor,
  REFERRAL,
  stageOf,
  today,
  type DealType,
  type ReferralStage,
  type ReferralStatus,
} from '@/lib/referrals/program';
import { BOOKED_SQL, phoneDigits } from '@/lib/referrals/store';
import { referralMigrations } from './migrations';

// Running the referral program (/admin/referrals): who sent whom, what each deal closed at, which
// client payments came in, and what is owed to the person who sent them. Money is sent by hand;
// this only keeps the record. The website side is in lib/referrals.

const PERMISSION = 'referrals:manage';
type Db = OpContext['db'];
type Row = Record<string, unknown>;

const str = (v: unknown) => (v == null ? '' : String(v));
const nowIso = () => new Date().toISOString();

export interface BoardCommission {
  id: string;
  referral_id: string;
  account_id: string;
  month_number: number;
  rate_bp: number;
  base_cents: number;
  amount_cents: number;
  client_paid_on: string;
  due_on: string;
  paid_on: string | null;
  paid_method: string;
  paid_note: string;
}

export interface BoardReferral {
  id: string;
  account_id: string;
  client_id: string;
  name: string;
  business_name: string;
  email: string;
  phone: string;
  products: string[];
  source: string;
  /** "self": they used their own link. "known": already in the CRM before the link. "" is clean. */
  flag: string;
  stage: ReferralStage;
  deal_type: DealType;
  base_cents: number;
  closed_on: string | null;
  notes: string;
  created_at: string;
  payments_in: number;
  payments_total: number;
  full_cents: number;
  /** The client payment we are waiting on, while the deal still earns. */
  next: { month_number: number; expected_on: string; commission_cents: number } | null;
}

export interface BoardAccount {
  id: string;
  email: string;
  name: string;
  phone: string;
  payout_method: string;
  status: string;
  admin_notes: string;
  created_at: string;
  login_count: number;
  last_login_at: string | null;
  last_login_method: string;
  clicks: number;
  referrals: number;
  signed: number;
  earned_cents: number;
  owed_cents: number;
}

export interface Board {
  today: string;
  accounts: BoardAccount[];
  referrals: BoardReferral[];
  commissions: BoardCommission[];
}

const toCommission = (r: Row): BoardCommission => ({
  id: str(r.id),
  referral_id: str(r.referral_id),
  account_id: str(r.account_id),
  month_number: Number(r.month_number),
  rate_bp: Number(r.rate_bp),
  base_cents: Number(r.base_cents),
  amount_cents: Number(r.amount_cents),
  client_paid_on: str(r.client_paid_on),
  due_on: str(r.due_on),
  paid_on: r.paid_on ? str(r.paid_on) : null,
  paid_method: str(r.paid_method),
  paid_note: str(r.paid_note),
});

async function board(db: Db): Promise<Board> {
  const [accounts, referrals, commissions] = await Promise.all([
    db.execute(`SELECT a.*,
        (SELECT COUNT(*) FROM taam_ref_logins g WHERE g.account_id = a.id) AS login_count,
        (SELECT MAX(created_at) FROM taam_ref_logins g WHERE g.account_id = a.id) AS last_login_at,
        (SELECT method FROM taam_ref_logins g WHERE g.account_id = a.id ORDER BY created_at DESC LIMIT 1) AS last_login_method,
        (SELECT COALESCE(SUM(clicks), 0) FROM taam_ref_links l WHERE l.account_id = a.id) AS clicks
      FROM taam_ref_accounts a ORDER BY a.created_at DESC`),
    db.execute(`SELECT r.*, ${BOOKED_SQL} AS booked FROM taam_referrals r ORDER BY r.created_at DESC`),
    db.execute('SELECT * FROM taam_ref_commissions ORDER BY due_on, month_number'),
  ]);
  const money = (commissions.rows as unknown as Row[]).map(toCommission);
  const list = (referrals.rows as unknown as Row[]).map((r): BoardReferral => {
    const type = str(r.deal_type) as DealType;
    const paymentsIn = money.filter((c) => c.referral_id === r.id).length;
    const base = Number(r.base_cents);
    const stage = stageOf(str(r.status) as ReferralStatus, Boolean(Number(r.booked)), type, paymentsIn);
    const month = paymentsIn + 1;
    return {
      id: str(r.id),
      account_id: str(r.account_id),
      client_id: str(r.client_id),
      name: str(r.name),
      business_name: str(r.business_name),
      email: str(r.email),
      phone: str(r.phone_digits),
      products: cleanProducts(str(r.products)),
      source: str(r.source),
      flag: str(r.flag),
      stage,
      deal_type: type,
      base_cents: base,
      closed_on: r.closed_on ? str(r.closed_on) : null,
      notes: str(r.notes),
      created_at: str(r.created_at),
      payments_in: paymentsIn,
      payments_total: paymentCount(type),
      full_cents: base ? fullPayoutCents(base, type) : 0,
      next: stage === 'closed' && r.closed_on ? { month_number: month, expected_on: addMonths(str(r.closed_on), paymentsIn), commission_cents: commissionCents(base, month) } : null,
    };
  });
  return {
    today: today(),
    referrals: list,
    commissions: money,
    accounts: (accounts.rows as unknown as Row[]).map((a): BoardAccount => {
      const sent = list.filter((r) => r.account_id === a.id);
      const mine = money.filter((c) => c.account_id === a.id);
      const total = (rows: BoardCommission[]) => rows.reduce((t, c) => t + c.amount_cents, 0);
      return {
        id: str(a.id),
        email: str(a.email),
        name: str(a.name),
        phone: str(a.phone),
        payout_method: str(a.payout_method),
        status: str(a.status),
        admin_notes: str(a.admin_notes),
        created_at: str(a.created_at),
        login_count: Number(a.login_count),
        last_login_at: a.last_login_at ? str(a.last_login_at) : null,
        last_login_method: str(a.last_login_method),
        clicks: Number(a.clicks),
        referrals: sent.length,
        signed: sent.filter((r) => ['closed', 'complete', 'ended'].includes(r.stage)).length,
        earned_cents: total(mine),
        owed_cents: total(mine.filter((c) => !c.paid_on)),
      };
    }),
  };
}

async function referralRow(db: Db, id: string): Promise<Row> {
  const found = await db.execute({ sql: 'SELECT * FROM taam_referrals WHERE id = ?', args: [id] });
  if (!found.rows[0]) throw new OpError(404, 'Referral not found');
  return found.rows[0] as unknown as Row;
}

async function paymentRows(db: Db, referralId: string): Promise<BoardCommission[]> {
  const found = await db.execute({ sql: 'SELECT * FROM taam_ref_commissions WHERE referral_id = ? ORDER BY month_number', args: [referralId] });
  return (found.rows as unknown as Row[]).map(toCommission);
}

const zId = z.string().min(1).max(64);
const zDay = z.string().refine(isDay, 'Use a real date, like 2027-01-15').describe('Date as YYYY-MM-DD');
const zBase = z.number().int().min(100).max(100_000_000).describe(`Whole cents. The monthly retainer only (or the one-time project price): leave out ${NOT_COUNTED}`);

const operations = [
  defineOp({
    name: 'list_referrals',
    description: `The whole referral program: people (accounts, with sign-in counts and what they are owed), the businesses they sent, and every commission. Pays ${REFERRAL.firstRateBp / 100}% of month 1, then ${REFERRAL.monthlyRateBp / 100}% a month for up to ${REFERRAL.monthlyMonths} more months, on the retainer only. A commission with no paid_on is still owed on due_on.`,
    method: 'GET',
    path: '/referrals',
    permission: PERMISSION,
    readOnly: true,
    input: z.object({}),
    run: async (_input, ctx) => board(ctx.db),
  }),
  defineOp({
    name: 'add_referral',
    description: 'Record a referral somebody made by phone or in person, without a link. Makes the referrer an account if their email is new; they can sign in with that email later.',
    method: 'POST',
    path: '/referrals',
    permission: PERMISSION,
    input: z.object({
      referrer_email: z.string().trim().toLowerCase().max(200).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a real email for the referrer'),
      referrer_name: z.string().trim().max(80).optional(),
      business_name: z.string().trim().min(1).max(200),
      name: z.string().trim().max(200).optional().describe('Contact person at the business'),
      email: z.string().trim().toLowerCase().max(200).optional(),
      phone: z.string().trim().max(40).optional(),
      products: z.array(z.string()).optional(),
    }),
    run: async (input, ctx) => {
      const at = nowIso();
      await ctx.db.execute({
        sql: 'INSERT INTO taam_ref_accounts (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING',
        args: [randomUUID(), input.referrer_email, input.referrer_name ?? '', at, at],
      });
      const account = await ctx.db.execute({ sql: 'SELECT id FROM taam_ref_accounts WHERE email = ?', args: [input.referrer_email] });
      const digits = phoneDigits(input.phone ?? '');
      const email = input.email ?? '';
      const taken = await ctx.db.execute({
        sql: `SELECT business_name FROM taam_referrals WHERE (? <> '' AND email = ?) OR (length(?) = 10 AND phone_digits = ?) LIMIT 1`,
        args: [email, email, digits, digits],
      });
      if (taken.rows[0]) throw new OpError(409, 'Someone already referred this business. The first referral counts.');
      const id = randomUUID();
      await ctx.db.execute({
        sql: `INSERT INTO taam_referrals (id, account_id, link_id, name, business_name, email, phone_digits, products, source, created_at, updated_at)
              VALUES (?, ?, '', ?, ?, ?, ?, ?, 'added_by_hand', ?, ?)`,
        args: [id, str(account.rows[0].id), input.name ?? '', input.business_name, email, digits, cleanProducts(input.products).join(','), at, at],
      });
      return { id };
    },
  }),
  defineOp({
    name: 'close_referral',
    description: 'Mark a referral as signed, with the amount the percentages are taken from. Call again to correct the amount or date. No commission is owed until record_client_payment.',
    method: 'POST',
    path: '/referrals/{id}/close',
    permission: PERMISSION,
    input: z.object({ id: zId, deal_type: z.enum(['monthly', 'one_time']), base_cents: zBase, closed_on: zDay.describe('The day the first payment is expected') }),
    run: async (input, ctx) => {
      await referralRow(ctx.db, input.id);
      const paid = await paymentRows(ctx.db, input.id);
      if (paid.length > paymentCount(input.deal_type)) throw new OpError(409, 'This deal already has monthly payments recorded, so it can’t become one-time.');
      await ctx.db.execute({
        sql: `UPDATE taam_referrals SET status = 'closed', deal_type = ?, base_cents = ?, closed_on = ?, updated_at = ? WHERE id = ?`,
        args: [input.deal_type, input.base_cents, input.closed_on, nowIso(), input.id],
      });
      return { ok: true };
    },
  }),
  defineOp({
    name: 'update_referral',
    description: 'Change a referral: "lost" when it did not sign, "ended" when a signed client left (stops future months, keeps what is already owed), "new" to reopen a lost one, "closed" to resume an ended one. Or save notes.',
    method: 'PATCH',
    path: '/referrals/{id}',
    permission: PERMISSION,
    input: z.object({ id: zId, status: z.enum(['new', 'lost', 'ended', 'closed']).optional(), notes: z.string().max(2000).optional() }),
    run: async (input, ctx) => {
      const row = await referralRow(ctx.db, input.id);
      if (input.status) {
        const signed = Number(row.base_cents) > 0;
        if ((input.status === 'ended' || input.status === 'closed') && !signed) throw new OpError(400, 'Mark it as signed with an amount first.');
        if ((input.status === 'new' || input.status === 'lost') && (await paymentRows(ctx.db, input.id)).length) throw new OpError(409, 'This client has payments recorded. Use "Client left" instead.');
      }
      await ctx.db.execute({
        sql: 'UPDATE taam_referrals SET status = ?, notes = ?, updated_at = ? WHERE id = ?',
        args: [input.status ?? str(row.status), input.notes ?? str(row.notes), nowIso(), input.id],
      });
      return { ok: true };
    },
  }),
  defineOp({
    name: 'record_client_payment',
    description: `The client's payment for a month came in: works out the commission and owes it to the referrer ${REFERRAL.payAfterDays} days later. month_number must be the next one due, so a double click can't count twice.`,
    method: 'POST',
    path: '/referrals/{id}/payments',
    permission: PERMISSION,
    input: z.object({ id: zId, month_number: z.number().int().min(1).max(12), client_paid_on: zDay, base_cents: zBase.optional().describe(`What they paid this month if it changed, in cents, without ${NOT_COUNTED}`) }),
    run: async (input, ctx) => {
      const row = await referralRow(ctx.db, input.id);
      if (row.status !== 'closed') throw new OpError(400, 'Mark this referral as signed first.');
      const already = await paymentRows(ctx.db, input.id);
      if (already.length >= paymentCount(str(row.deal_type) as DealType)) throw new OpError(409, 'Every commission month for this client is already recorded.');
      if (input.month_number !== already.length + 1) throw new OpError(409, `Month ${input.month_number} is already recorded.`);
      const base = input.base_cents ?? Number(row.base_cents);
      const amount = commissionCents(base, input.month_number);
      const id = randomUUID();
      const made = await ctx.db.execute({
        sql: `INSERT OR IGNORE INTO taam_ref_commissions (id, referral_id, account_id, month_number, rate_bp, base_cents, amount_cents, client_paid_on, due_on, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [id, input.id, str(row.account_id), input.month_number, rateFor(input.month_number), base, amount, input.client_paid_on, addDays(input.client_paid_on, REFERRAL.payAfterDays), nowIso()],
      });
      if (!made.rowsAffected) throw new OpError(409, `Month ${input.month_number} is already recorded.`);
      return { id, amount_cents: amount, due_on: addDays(input.client_paid_on, REFERRAL.payAfterDays) };
    },
  }),
  defineOp({
    name: 'undo_client_payment',
    description: 'Take back the newest client payment recorded on a referral (a mistake, a refund or a bounced payment). Not possible once the referrer was paid for it.',
    method: 'DELETE',
    path: '/referrals/commissions/{id}',
    permission: PERMISSION,
    input: z.object({ id: zId }),
    run: async ({ id }, ctx) => {
      const gone = await ctx.db.execute({
        sql: `DELETE FROM taam_ref_commissions WHERE id = ? AND paid_on IS NULL
              AND month_number = (SELECT MAX(c.month_number) FROM taam_ref_commissions c WHERE c.referral_id = taam_ref_commissions.referral_id)`,
        args: [id],
      });
      if (!gone.rowsAffected) throw new OpError(409, 'Only the newest payment can be undone, and only before the referrer is paid.');
      return { ok: true };
    },
  }),
  defineOp({
    name: 'mark_commission_paid',
    description: 'Record that the referrer was paid, by hand, for one commission. This does not move any money.',
    method: 'POST',
    path: '/referrals/commissions/{id}/paid',
    permission: PERMISSION,
    input: z.object({ id: zId, paid_on: zDay, method: z.enum(['direct_deposit', 'cash', 'other']), note: z.string().trim().max(300).optional() }),
    run: async (input, ctx) => {
      const done = await ctx.db.execute({
        sql: 'UPDATE taam_ref_commissions SET paid_on = ?, paid_method = ?, paid_note = ? WHERE id = ? AND paid_on IS NULL',
        args: [input.paid_on, input.method, input.note ?? '', input.id],
      });
      if (!done.rowsAffected) throw new OpError(409, 'That one is already marked as paid.');
      return { ok: true };
    },
  }),
  defineOp({
    name: 'unmark_commission_paid',
    description: 'Undo "paid" on a commission marked by mistake: it goes back to owed.',
    method: 'POST',
    path: '/referrals/commissions/{id}/unpaid',
    permission: PERMISSION,
    input: z.object({ id: zId }),
    run: async ({ id }, ctx) => {
      await ctx.db.execute({ sql: `UPDATE taam_ref_commissions SET paid_on = NULL, paid_method = '', paid_note = '' WHERE id = ?`, args: [id] });
      return { ok: true };
    },
  }),
  defineOp({
    name: 'update_referral_account',
    description: 'Change a referrer: pause them (their links stop working and count nothing new) or turn them back on, how they want to be paid, and private notes. Never put bank details in the notes.',
    method: 'PATCH',
    path: '/referral-accounts/{id}',
    permission: PERMISSION,
    input: z.object({ id: zId, status: z.enum(['active', 'paused']).optional(), payout_method: z.enum(['', 'direct_deposit', 'cash']).optional(), admin_notes: z.string().max(2000).optional() }),
    run: async (input, ctx) => {
      const found = await ctx.db.execute({ sql: 'SELECT * FROM taam_ref_accounts WHERE id = ?', args: [input.id] });
      const row = found.rows[0];
      if (!row) throw new OpError(404, 'Person not found');
      await ctx.db.execute({
        sql: 'UPDATE taam_ref_accounts SET status = ?, payout_method = ?, admin_notes = ?, updated_at = ? WHERE id = ?',
        args: [input.status ?? str(row.status), input.payout_method ?? str(row.payout_method), input.admin_notes ?? str(row.admin_notes), nowIso(), input.id],
      });
      return { ok: true };
    },
  }),
  defineOp({
    name: 'list_referral_logins',
    description: 'The latest sign-ins to the referral program, newest first: who, when, how (Google or email code) and on what browser.',
    method: 'GET',
    path: '/referral-logins',
    permission: PERMISSION,
    readOnly: true,
    input: z.object({}),
    run: async (_input, ctx) => {
      const found = await ctx.db.execute(
        `SELECT g.id, g.account_id, g.method, g.user_agent, g.created_at, a.name, a.email FROM taam_ref_logins g JOIN taam_ref_accounts a ON a.id = g.account_id ORDER BY g.created_at DESC LIMIT 200`
      );
      return { logins: (found.rows as unknown as Row[]).map((r) => ({ id: str(r.id), account_id: str(r.account_id), method: str(r.method), user_agent: str(r.user_agent), created_at: str(r.created_at), name: str(r.name), email: str(r.email) })) };
    },
  }),
];

export const taamReferralsModule = defineModule({
  id: 'taam-referrals',
  label: 'Referral program',
  description: 'People who send TAAM clients: their links, the businesses they sent, and what we owe them.',
  // Owner and admins only: it holds what people are paid.
  permissions: { [PERMISSION]: [] },
  migrations: referralMigrations,
  nav: [{ group: 'Sales', label: 'Referrals', href: '/referrals', icon: 'Handshake', permission: PERMISSION, order: 245 }],
  operations,
});
