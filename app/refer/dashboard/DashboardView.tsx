'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { isPlausiblePhone } from '@/app/lib/cta';
import CallTime from '@/components/booking/CallTime';
import TimePicker, { type Person } from '@/components/booking/TimePicker';
import Arrow from '@/components/editorial/Arrow';
import Mascot from '@/components/editorial/Mascot';
import ProductPicker from '@/components/referrals/ProductPicker';
import { BUSINESS } from '@/lib/business';
import { PAYOUT_METHODS, payoutLabel, prettyDay, productLabel, REFERRAL, STAGE_LABELS, usd } from '@/lib/referrals/program';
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

/** "your videos and a website": the picked products, in the middle of a sentence. */
function wantLine(products: string[]): string {
  const words: Record<string, string> = { video: 'videos', social: 'social media', ads: 'ads', website: 'your website', seo: 'showing up on Google' };
  const list = products.map((p) => words[p]).filter(Boolean);
  if (!list.length) return 'your marketing';
  return list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
}

const messageFor = (link: RefLink, url: string) =>
  `Hey, if you want help with ${wantLine(link.products)}, talk to TAAM. Book a call here: ${url} (They pay me if you sign with them, just so you know.)`;

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState('');
  return (
    <button
      type="button"
      className="btn btn-ghost !px-5 !py-3"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone('Copied');
        } catch {
          setDone('Press and hold to copy');
        }
        setTimeout(() => setDone(''), 2000);
      }}
    >
      <span aria-live="polite">{done || label}</span>
    </button>
  );
}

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

function LinkMaker({ onMade }: { onMade: (link: RefLink) => void }) {
  const [products, setProducts] = useState<string[]>([]);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const { link } = await post<{ link: RefLink }>('/api/referrals/links', { products, label });
          setProducts([]);
          setLabel('');
          onMade(link);
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <ProductPicker legend="What might they need?" value={products} onChange={setProducts} />
      <div className="mt-8 max-w-md">
        <label className="block font-bold" htmlFor="rl-label">Who is it for? <span className="font-medium opacity-80">(optional, only you see it)</span></label>
        <input id="rl-label" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} className={inputClass} placeholder="Mike's HVAC" />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" disabled={busy} className="btn btn-solid mt-8">{busy ? 'Making it…' : <>Make my link <Arrow dir="right" /></>}</button>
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
}

export default function DashboardView({ account: me, typedPhone, data, call, booking, site }: Props) {
  const router = useRouter();
  const incomplete = !me.name || !me.phone || !me.payout_method;
  const [booked, setBooked] = useState(false);
  const [editing, setEditing] = useState(false);
  const [fresh, setFresh] = useState<RefLink | null>(null);
  const urlOf = (l: RefLink) => `${site}/r/${l.code}`;
  const { totals } = data;
  const money = [
    { label: 'Coming to you', value: totals.owed_cents },
    { label: 'Paid so far', value: totals.paid_cents },
    { label: 'Earned in total', value: totals.earned_cents },
  ];

  return (
    <>
      <section className="tone-ink">
        <div className="gutter pt-32 pb-14 md:pt-36">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h1 className="display display-lg">{me.name ? `Hey, ${me.name.split(/\s+/)[0]}.` : 'Welcome.'}</h1>
            <button
              type="button"
              className="link-line font-semibold text-[color:var(--tone-muted)]"
              onClick={async () => {
                await post('/api/referrals/logout', {}).catch(() => undefined);
                router.push(REFERRAL.paths.page);
                router.refresh();
              }}
            >
              Log out ({me.email})
            </button>
          </div>
          {me.status !== 'active' && <p className="mt-8 rounded-2xl bg-taam-orange px-6 py-4 font-semibold">Your account is paused, so your links are off. Call us at {BUSINESS.phone}.</p>}
          {call && (
            <p className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 rounded-2xl bg-white px-6 py-4 font-semibold text-taam-near-black">
              <span>Your call with us: <CallTime iso={call.start_at} className="font-extrabold" /></span>
              <Link href={`/c/booking/${call.manage_token}`} className="font-extrabold underline underline-offset-4">Change or cancel</Link>
            </p>
          )}
          <dl className="mt-12 grid grid-cols-1 border-t-2 rule sm:grid-cols-3">
            {money.map((m, i) => (
              <div key={m.label} className="flex items-baseline justify-between gap-4 border-b-2 rule py-5 sm:block sm:border-b-0 sm:py-8">
                <dt className="font-semibold text-[color:var(--tone-muted)]">{m.label}</dt>
                <dd className={`display text-[clamp(2rem,5vw,4.5rem)] tabular-nums sm:mt-3 ${i === 0 ? 'text-taam-orange' : ''}`}>{usd(m.value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {booking && (
        <section className="tone-orange">
          <div className="gutter grid grid-cols-12 gap-x-6 gap-y-10 py-16 md:py-24">
            <h2 className="display display-md col-span-12 lg:col-span-4">{booked ? 'You’re booked.' : 'Pick a time for your call.'}</h2>
            <div className="col-span-12 lg:col-span-7 lg:col-start-6">
              <TimePicker slug={booking.slug} person={booking.person} source="link" linkToken={booking.token} onBooked={() => setBooked(true)} />
            </div>
          </div>
        </section>
      )}

      <section className={booking ? 'tone-ink' : 'tone-orange'}>
        <div className="gutter py-16 md:py-24">
          {incomplete || editing ? (
            <div className="max-w-3xl">
              <h2 className="display display-md mb-10">{incomplete ? 'First, how do we pay you?' : 'Your details'}</h2>
              <ProfileForm me={me} typedPhone={typedPhone} onDone={() => { setEditing(false); router.refresh(); }} />
            </div>
          ) : (
            <div className="grid grid-cols-12 gap-x-6 gap-y-12">
              <div className="col-span-12 lg:col-span-8">
                {fresh ? (
                  <div aria-live="polite">
                    <h2 className="display display-md mb-8">Your link is ready.</h2>
                    <p className="break-all text-xl font-extrabold md:text-3xl">{urlOf(fresh).replace(/^https?:\/\//, '')}</p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <CopyButton text={urlOf(fresh)} label="Copy link" />
                      <CopyButton text={messageFor(fresh, urlOf(fresh))} label="Copy a text to send" />
                    </div>
                    <p className="mt-8 max-w-xl border-l-2 border-white pl-5 font-medium leading-relaxed">{messageFor(fresh, urlOf(fresh))}</p>
                    <button type="button" className="link-line mt-10 font-bold" onClick={() => setFresh(null)}>Make another link</button>
                  </div>
                ) : (
                  <>
                    <h2 className="display display-md mb-10">Make a link.</h2>
                    <LinkMaker onMade={(l) => { setFresh(l); router.refresh(); }} />
                  </>
                )}
              </div>
              <Mascot pose={fresh ? 'famous' : 'fishing'} size={352} className="mascot-bob col-span-4 hidden h-auto w-full self-end lg:block" />
            </div>
          )}
        </div>
      </section>

      <section className={booking ? 'tone-orange' : 'tone-ink'}>
        <div className="gutter grid gap-20 py-16 md:py-24">
          <div>
            <h2 className="display display-md mb-8">Who you sent.</h2>
            {data.referrals.length === 0 ? (
              <p className="lede max-w-xl text-[color:var(--tone-muted)]">Nobody yet. Send your link to one owner you know today. When they fill it in, they show up here.</p>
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
                        {l.products.length ? l.products.map(productLabel).join(', ') : 'Anything'} · {l.clicks} {l.clicks === 1 ? 'open' : 'opens'} · {l.referrals} sent the form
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
                <button type="button" className="text-white underline underline-offset-4" onClick={() => { setEditing(true); window.scrollTo({ top: 0 }); }}>Change your details</button>.{' '}
              </>
            )}
            Question? Call <a href={BUSINESS.phoneHref} className="text-white underline underline-offset-4">{BUSINESS.phone}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
