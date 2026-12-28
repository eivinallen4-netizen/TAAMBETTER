import { createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { OpContext } from '@taam/crm/server';
import { crm } from '@/crm';
import { SITE_URL } from '@/lib/site-url';

// Sign-in for the referral program: a 6-digit code by email, or Google. The same two ways the CRM
// signs people in, but kept fully apart from it: its own tables, its own cookie, its own signature,
// so a referral account can never open /admin. Anyone can make an account by proving their email.

type Db = OpContext['db'];

const SESSION_COOKIE = 'taam_ref_session';
/** Readable by the page (holds no secret), so the top bar can say "Your referrals" without a request. */
export const SIGNED_IN_HINT = 'taam_ref_in';
const SESSION_DAYS = 60;
export const GOOGLE_STATE_COOKIE = 'taam_ref_google_state';

const CODE_TTL_MINUTES = 10;
const CODE_MAX_ATTEMPTS = 5;
const RESEND_AFTER_SECONDS = 30;
const CODES_PER_HOUR = 6;

export interface Account {
  id: string;
  email: string;
  name: string;
  phone: string;
  payout_method: string;
  status: string;
}

const now = () => new Date().toISOString();
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
export const refDb = async (): Promise<Db> => (await crm.context()).db;
export const normalizeEmail = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase().slice(0, 200) : '');
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function sign(purpose: string, value: string): string {
  const secret = process.env.CRM_SESSION_SECRET ?? process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('CRM_SESSION_SECRET must be set to at least 32 characters');
  return createHmac('sha256', secret).update(`taam-referral:${purpose}:${value}`).digest('base64url');
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function toAccount(row: Record<string, unknown>): Account {
  const s = (k: string) => String(row[k] ?? '');
  return { id: s('id'), email: s('email'), name: s('name'), phone: s('phone'), payout_method: s('payout_method'), status: s('status') };
}

// ---------- Email codes ----------

/** A fresh code for this address, or why there isn't one. Any older unused code stops working. */
export async function createCode(db: Db, email: string): Promise<{ code: string } | { error: 'too_soon' | 'too_many' }> {
  const recent = await db.execute({
    sql: 'SELECT created_at, used_at FROM taam_ref_codes WHERE email = ? AND created_at > ? ORDER BY created_at DESC',
    args: [email, ago(60 * 60_000)],
  });
  if (recent.rows.length >= CODES_PER_HOUR) return { error: 'too_many' };
  const last = recent.rows[0];
  if (last && !last.used_at && String(last.created_at) > ago(RESEND_AFTER_SECONDS * 1000)) return { error: 'too_soon' };
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await db.batch(
    [
      { sql: 'UPDATE taam_ref_codes SET used_at = ? WHERE email = ? AND used_at IS NULL', args: [now(), email] },
      {
        sql: 'INSERT INTO taam_ref_codes (id, email, code_hash, expires_at, attempts, created_at) VALUES (?, ?, ?, ?, 0, ?)',
        args: [randomUUID(), email, sign('code', `${email}:${code}`), new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString(), now()],
      },
    ],
    'write'
  );
  return { code };
}

/** Forgets the newest unused code, so a failed email does not make the person wait to try again. */
export async function dropCode(db: Db, email: string): Promise<void> {
  await db.execute({ sql: 'DELETE FROM taam_ref_codes WHERE email = ? AND used_at IS NULL', args: [email] });
}

/** Each code works once, for 10 minutes, with at most 5 tries. */
export async function checkCode(db: Db, email: string, typed: string): Promise<boolean> {
  const code = typed.replace(/\D/g, '');
  if (code.length !== 6) return false;
  const found = await db.execute({ sql: 'SELECT id, code_hash FROM taam_ref_codes WHERE email = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1', args: [email] });
  const row = found.rows[0];
  if (!row) return false;
  // The try is counted before the code is compared, so guesses sent at the same moment can't slip past the limit.
  const attempt = await db.execute({
    sql: 'UPDATE taam_ref_codes SET attempts = attempts + 1 WHERE id = ? AND used_at IS NULL AND attempts < ? AND expires_at > ?',
    args: [String(row.id), CODE_MAX_ATTEMPTS, now()],
  });
  if (attempt.rowsAffected === 0) return false;
  if (!same(String(row.code_hash), sign('code', `${email}:${code}`))) return false;
  const used = await db.execute({ sql: 'UPDATE taam_ref_codes SET used_at = ? WHERE id = ? AND used_at IS NULL', args: [now(), String(row.id)] });
  return used.rowsAffected === 1;
}

// ---------- Accounts and sessions ----------

/** Signs a person in once their email is proven: makes the account the first time, and logs every sign-in. */
export async function signIn(db: Db, who: { email: string; name?: string }, method: 'google' | 'email_code', userAgent: string): Promise<Account> {
  const at = now();
  const name = (who.name ?? '').trim().slice(0, 80);
  await db.execute({
    sql: `INSERT INTO taam_ref_accounts (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT (email) DO UPDATE SET name = CASE WHEN taam_ref_accounts.name = '' THEN excluded.name ELSE taam_ref_accounts.name END`,
    args: [randomUUID(), who.email, name, at, at],
  });
  const found = await db.execute({ sql: 'SELECT * FROM taam_ref_accounts WHERE email = ?', args: [who.email] });
  const account = toAccount(found.rows[0] as unknown as Record<string, unknown>);
  await db.execute({
    sql: 'INSERT INTO taam_ref_logins (id, account_id, method, user_agent, created_at) VALUES (?, ?, ?, ?, ?)',
    args: [randomUUID(), account.id, method, userAgent.slice(0, 300), at],
  });
  await setSession(account.id);
  return account;
}

async function setSession(accountId: string): Promise<void> {
  const maxAge = SESSION_DAYS * 86_400;
  const body = Buffer.from(JSON.stringify({ id: accountId, exp: Date.now() + maxAge * 1000 })).toString('base64url');
  const jar = await cookies();
  const base = { secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge };
  jar.set(SESSION_COOKIE, `${body}.${sign('session', body)}`, { ...base, httpOnly: true });
  jar.set(SIGNED_IN_HINT, '1', { ...base, httpOnly: false });
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(SIGNED_IN_HINT);
}

/** The signed-in person, or null. */
export async function currentAccount(): Promise<Account | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value ?? '';
  const [body, signature] = value.split('.');
  if (!body || !signature || !same(signature, sign('session', body))) return null;
  let session: { id?: string; exp?: number };
  try {
    session = JSON.parse(Buffer.from(body, 'base64url').toString());
  } catch {
    return null;
  }
  if (!session.id || !session.exp || session.exp < Date.now()) return null;
  const found = await (await refDb()).execute({ sql: 'SELECT * FROM taam_ref_accounts WHERE id = ?', args: [session.id] });
  return found.rows[0] ? toAccount(found.rows[0] as unknown as Record<string, unknown>) : null;
}

// ---------- Google ----------

export const googleConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
/** This exact address has to be on the Google login's list of allowed redirect URIs. */
export const googleRedirectUri = () => `${SITE_URL}/api/referrals/google/callback`;
export const newState = () => randomBytes(24).toString('base64url');
export const statesMatch = (a: string, b: string) => Boolean(a) && same(a, b);

export function googleAuthUrl(state: string): string {
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? '',
    redirect_uri: googleRedirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  })}`;
}

/** Swaps Google's one-time code for the person's verified email and name. Null when Google says no. */
export async function googleProfile(code: string): Promise<{ email: string; name: string } | null> {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      redirect_uri: googleRedirectUri(),
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!tokenRes.ok) return null;
  const { access_token } = (await tokenRes.json()) as { access_token?: string };
  if (!access_token) return null;
  const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { authorization: `Bearer ${access_token}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!infoRes.ok) return null;
  const info = (await infoRes.json()) as { email?: string; email_verified?: boolean; name?: string };
  if (!info.email || info.email_verified !== true) return null;
  return { email: normalizeEmail(info.email), name: typeof info.name === 'string' ? info.name : '' };
}
