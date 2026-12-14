#!/usr/bin/env node
// Sends a test "Booked Call" event to Klaviyo, the same event a real booking on the site sends, so
// the booking follow-up flow fires for one phone number or email.
//
//   node scripts/klaviyo-test-booking.mjs 7025550123
//   node scripts/klaviyo-test-booking.mjs someone@example.com
//
// Reads KLAVIYO_API_KEY from .env.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const line of fs.existsSync(path.join(root, '.env')) ? fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/) : []) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

const key = (process.env.KLAVIYO_API_KEY || '').trim();
if (!key) throw new Error('Set KLAVIYO_API_KEY in .env first (Klaviyo > Settings > API keys, a private key with Events and Profiles write access)');

const to = (process.argv[2] || '').trim();
const isEmail = to.includes('@');
const digits = to.replace(/\D/g, '');
const phone = isEmail ? '' : digits.length === 10 ? `+1${digits}` : digits.length === 11 && digits.startsWith('1') ? `+${digits}` : '';
if (!isEmail && !phone) throw new Error('Pass a US phone number or an email address');

const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
start.setMinutes(0, 0, 0);
const end = new Date(start.getTime() + 30 * 60 * 1000);

const res = await fetch('https://a.klaviyo.com/api/events', {
  method: 'POST',
  headers: {
    Authorization: `Klaviyo-API-Key ${key}`,
    revision: '2025-10-15',
    accept: 'application/vnd.api+json',
    'content-type': 'application/vnd.api+json',
  },
  body: JSON.stringify({
    data: {
      type: 'event',
      attributes: {
        properties: {
          test: true,
          call_name: 'TAAM strategy call',
          call_start: start.toISOString(),
          call_end: end.toISOString(),
          call_time_pacific: start.toLocaleString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }),
          join_url: '',
          reschedule_url: '',
          cancel_url: '',
        },
        metric: { data: { type: 'metric', attributes: { name: 'Booked Call' } } },
        profile: { data: { type: 'profile', attributes: isEmail ? { email: to.toLowerCase() } : { phone_number: phone } } },
      },
    },
  }),
});

if (!res.ok) throw new Error(`Klaviyo ${res.status}: ${(await res.text()).slice(0, 500)}`);
console.log(`Klaviyo accepted a test "Booked Call" event for ${isEmail ? to : phone} (HTTP ${res.status}).`);
