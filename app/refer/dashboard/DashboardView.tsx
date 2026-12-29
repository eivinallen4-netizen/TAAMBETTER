'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { isPlausiblePhone } from '@/app/lib/cta';
import CallTime from '@/components/booking/CallTime';
import TimePicker, { type Person } from '@/components/booking/TimePicker';
import SendReferral, { CopyButton } from '@/components/referrals/SendReferral';
import { BUSINESS } from '@/lib/business';
import { PAYOUT_METHODS, payoutLabel, prettyDay, REFERRAL, STAGE_LABELS, usd } from '@/lib/referrals/program';
import type { Dashboard, RefLink } from '@/lib/referrals/store';

interface Me {
  name: string;
  email: string;
  phone: string;
  payout_method: string;
  status: string;
}

const inputClass =
  'w-full px-0 py-3 bg-transparent border-0 border-b-2 border-white/50 focus:border-white outline-none text-white text-lg font-semibold placeholder-white/50 transition';

async function post<T>(path: string, body: object): Promise<T> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const data = (await res?.json().catch(() => ({}))) as T & { error?: string };
  if (!res?.ok) throw new Error(data?.error ?? 'Something went wrong. Try again.');
  return data;
}

const ErrorNote = ({ children }: { children: string }) => (
  <p role="alert" className="mt-4 rounded-lg bg-taam-near-black px-4 py-3 text-sm font-semibold">{children}</p>
);

function ProfileForm({ me, typedPhone, onDone }: { me: Me; typedPhone: string; onDone: () => void }) {
  const [form, setForm] = useState({ name: me.name, phone: me.phone || typedPhone, payout_method: me.payout_method });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ready = form.name.trim() && isPlausiblePhone(form.phone) && form.payout_method;
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await post('/api/referrals/profile', form);
          onDone();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div>
          <label className="block font-bold" htmlFor="rp-name">Your name</label>
          <input id="rp-name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} placeholder="Jane Smith" />
        </div>
        <div>
          <label className="block font-bold" htmlFor="rp-phone">Phone</label>
          <input id="rp-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} placeholder="(555) 123-4567" />
        </div>
      </div>
      <fieldset className="mt-8">
        <legend className="mb-3 font-bold">How do you want to get paid?</legend>
        <div className="flex flex-wrap gap-2.5">
          {PAYOUT_METHODS.map((m) => (
            <label key={m.value} className={`cursor-pointer rounded-full px-5 py-3 font-semibold transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 ${form.payout_method === m.value ? 'bg-white text-taam-near-black' : 'shadow-[inset_0_0_0_2px_rgba(255,255,255,0.55)]'}`}>
              <input type="radio" name="payout" className="sr-only" checked={form.payout_method === m.value} onChange={() => setForm({ ...form, payout_method: m.value })} />
              {m.label}
            </label>
          ))}
        </div>
        <p className="mt-4 text-sm font-semibold text-white/85">We call you for bank details once you have money coming. Never send them through the site.</p>
      </fieldset>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" disabled={!ready || busy} className="btn btn-solid mt-8 disabled:opacity-50 disabled:pointer-events-none">{busy ? 'Saving…' : 'Save'}</button>
    </form>
  );
}

interface Props {
  account: Me;
  /** The number they gave on a form here, to start their details with. */
  typedPhone: string;
  data: Dashboard;
  /** Their own next call with us. */
  call: { manage_token: string; start_at: string } | null;
  /** Their own call, still to be booked. */
  booking: { token: string; slug: string; person: Person } | null;
  site: string;
  google: boolean;
}

export default function DashboardView({ account: me, typedPhone, data, call, booking, site, google }: Props) {
  const router = useRouter();
  const incomplete = !me.name || !me.phone || !me.payout_method;
  const [booked, setBooked] = useState(false);
  const [editing, setEditing] = useState(false);
  const paying = incomplete || editing;
  // Orange and ink take turns, whichever sections are on the page.
  const payTone = booking ? 'tone-orange' : 'tone-ink';
  const listTone = Boolean(booking) === paying ? 'tone-ink' : 'tone-orange';
  const urlOf = (l: RefLink) => `${site}/r/${l.code}`;
  const { totals } = data;
  const money = [
    { label: 'Coming to you', value: totals.owed_cents },
    { label: 'Paid so far', value: totals.paid_cents },
    { label: 'Earned in total', value: totals.earned_cents },
  ];

  return (
    <>
      <section className="tone-orange">
        <div className="gutter pt-32 pb-14 md:pt-36">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h1 className="display display-lg">{me.name ? `Hey, ${me.name.split(/\s+/)[0]}.` : 'Welcome.'}</h1>
            <button
              type="button"
              className="link-line font-semibold text-white"
              onClick={async () => {
                await post('/api/referrals/logout', {}).catch(() => undefined);
                router.push(REFERRAL.paths.page);
                router.refresh();
              }}
            >
              Log out ({me.email})
            </button>
          </div>
          {me.status !== 'active' && <p className="mt-8 rounded-2xl bg-taam-near-black px-6 py-4 font-semibold">Your account is paused, so your links are off. Call us at {BUSINESS.phone}.</p>}
          {call && (
            <p className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 rounded-2xl bg-white px-6 py-4 font-semibold text-taam-near-black">
              <span>Your call with us: <CallTime iso={call.start_at} className="font-extrabold" /></span>
              <Link href={`/c/booking/${call.manage_token}`} className="font-extrabold underline underline-offset-4">Change or cancel</Link>
            </p>
          )}
          {me.status === 'active' && (
            <div className="mt-12">
              <SendReferral google={google} site={site} onDashboard />
            </div>
          )}
        </div>
      </section>

      {booking && (
        <section className="tone-ink">
          <div className="gutter grid grid-cols-12 gap-x-6 gap-y-10 py-16 md:py-24">
            <h2 className="display display-md col-span-12 lg:col-span-4">{booked ? 'You’re booked.' : 'Pick a time for your call.'}</h2>
            <div className="col-span-12 lg:col-span-7 lg:col-start-6">
              <TimePicker slug={booking.slug} person={booking.person} source="link" linkToken={booking.token} onBooked={() => setBooked(true)} />
            </div>
          </div>
        </section>
      )}

      {paying && (
        <section id="pay" className={`${payTone} scroll-mt-20`}>
          <div className="gutter max-w-4xl py-16 md:py-24">
            <h2 className="display display-md mb-10">{incomplete ? 'How do we pay you?' : 'Your details'}</h2>
            <ProfileForm me={me} typedPhone={typedPhone} onDone={() => { setEditing(false); router.refresh(); }} />
          </div>
        </section>
      )}

      <section className={listTone}>
        <div className="gutter grid gap-20 py-16 md:py-24">
          <dl className="grid grid-cols-1 border-t-2 rule sm:grid-cols-3">
            {money.map((m, i) => (
              <div key={m.label} className="flex items-baseline justify-between gap-4 border-b-2 rule py-5 sm:block sm:border-b-0 sm:py-8">
                <dt className="font-semibold text-[color:var(--tone-muted)]">{m.label}</dt>
                <dd className={`display text-[clamp(2rem,5vw,4.5rem)] tabular-nums sm:mt-3 ${i === 0 && listTone === 'tone-ink' ? 'text-taam-orange' : ''}`}>{usd(m.value)}</dd>
              </div>
            ))}
          </dl>
          <div>
            <h2 className="display display-md mb-8">Who you sent.</h2>
            {data.referrals.length === 0 ? (
              <p className="lede max-w-xl text-[color:var(--tone-muted)]">Nobody yet. Send one owner you know a link today. When they book, they show up here.</p>
            ) : (
              <ul className="border-t-2 rule">
                {data.referrals.map((r) => (
                  <li key={r.id} className="grid grid-cols-2 items-baseline gap-x-6 gap-y-1 border-b-2 rule py-5 md:grid-cols-4">
                    <span className="text-lg font-bold">{r.who}</span>
                    <span className="text-right font-bold md:text-left">{STAGE_LABELS[r.stage]}</span>
                    <span className="text-[color:var(--tone-muted)]">
                      {r.full_cents ? `Paid us ${r.payments_in} of ${r.payments_total}` : `Sent ${prettyDay(r.created_at)}`}
                    </span>
                    <span className="text-right font-semibold tabular-nums">
                      {r.full_cents ? <>{usd(r.earned_cents)} <span className="font-medium text-[color:var(--tone-muted)]">{r.stage === 'closed' ? `of ${usd(r.full_cents)}` : 'earned'}</span></> : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {data.upcoming.length > 0 && (
            <div>
              <h2 className="display display-md mb-8">Money coming.</h2>
              <ul className="border-t-2 rule">
                {data.upcoming.map((u) => (
                  <li key={u.id} className="flex items-baseline justify-between gap-6 border-b-2 rule py-5">
                    <span className="font-bold">{u.who}</span>
                    <span className="text-right"><span className="text-lg font-extrabold tabular-nums">{usd(u.amount_cents)}</span> <span className="text-[color:var(--tone-muted)]">around {prettyDay(u.due_on)}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.links.length > 0 && (
            <div>
              <h2 className="display display-md mb-8">Your links.</h2>
              <ul className="border-t-2 rule">
                {data.links.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b-2 rule py-5">
                    <div className="min-w-0">
                      <p className="break-all text-lg font-bold">{l.label || urlOf(l).replace(/^https?:\/\/(www\.)?/, '')}</p>
                      <p className="mt-1 text-[color:var(--tone-muted)]">
                        {l.clicks} {l.clicks === 1 ? 'open' : 'opens'} · {l.referrals} booked
                      </p>
                    </div>
                    <CopyButton text={urlOf(l)} label="Copy link" />
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="max-w-2xl font-medium leading-relaxed text-[color:var(--tone-muted)]">
            {!incomplete && (
              <>
                We pay you by {payoutLabel(me.payout_method).toLowerCase()}, about a week after each client payment.{' '}
                <button type="button" className="text-white underline underline-offset-4" onClick={() => { setEditing(true); setTimeout(() => document.getElementById('pay')?.scrollIntoView({ behavior: 'smooth' }), 50); }}>Change your details</button>.{' '}
              </>
            )}
            Question? Call <a href={BUSINESS.phoneHref} className="text-white underline underline-offset-4">{BUSINESS.phone}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
