import type { Migration } from '@taam/crm/server';

// The referral program (lib/referrals). Accounts are the people who signed in, referrals are the
// businesses they sent, commissions are one row per client payment that earned someone money.
// Bank details are never stored here: only how the person wants to be paid.

export const referralMigrations: Migration[] = [
  {
    id: '9200_taam_referrals',
    statements: [
      `CREATE TABLE IF NOT EXISTS taam_ref_accounts (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        payout_method TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active',
        admin_notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS taam_ref_logins (
        id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        method TEXT NOT NULL,
        user_agent TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS taam_ref_logins_account ON taam_ref_logins (account_id, created_at)`,
      `CREATE TABLE IF NOT EXISTS taam_ref_codes (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        used_at TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS taam_ref_codes_email ON taam_ref_codes (email, created_at)`,
      `CREATE TABLE IF NOT EXISTS taam_ref_links (
        id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        code TEXT NOT NULL UNIQUE,
        label TEXT NOT NULL DEFAULT '',
        products TEXT NOT NULL DEFAULT '',
        clicks INTEGER NOT NULL DEFAULT 0,
        last_clicked_at TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS taam_ref_links_account ON taam_ref_links (account_id)`,
      `CREATE TABLE IF NOT EXISTS taam_referrals (
        id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        link_id TEXT NOT NULL,
        client_id TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL DEFAULT '',
        business_name TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        phone_digits TEXT NOT NULL DEFAULT '',
        products TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT '',
        flag TEXT NOT NULL DEFAULT '',
        booking_url TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'new',
        deal_type TEXT NOT NULL DEFAULT 'monthly',
        base_cents INTEGER NOT NULL DEFAULT 0,
        closed_on TEXT,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS taam_referrals_account ON taam_referrals (account_id)`,
      `CREATE INDEX IF NOT EXISTS taam_referrals_email ON taam_referrals (email)`,
      `CREATE INDEX IF NOT EXISTS taam_referrals_phone ON taam_referrals (phone_digits)`,
      `CREATE TABLE IF NOT EXISTS taam_ref_commissions (
        id TEXT PRIMARY KEY,
        referral_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        month_number INTEGER NOT NULL,
        rate_bp INTEGER NOT NULL,
        base_cents INTEGER NOT NULL,
        amount_cents INTEGER NOT NULL,
        client_paid_on TEXT NOT NULL,
        due_on TEXT NOT NULL,
        paid_on TEXT,
        paid_method TEXT NOT NULL DEFAULT '',
        paid_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        UNIQUE (referral_id, month_number)
      )`,
      `CREATE INDEX IF NOT EXISTS taam_ref_commissions_account ON taam_ref_commissions (account_id)`,
    ],
  },
];
