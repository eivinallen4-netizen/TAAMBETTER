'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import SpamTrap from '@/components/SpamTrap';
import Arrow from '@/components/editorial/Arrow';
import { BOOKING_PATH } from '@/lib/brand-email';
import { BUSINESS } from '@/lib/business';

// The one calendar on the TAAM site. It sits inside forms and pages in the site's own look, reads
// free times from the CRM and books straight into it. Whoever already told us who they are only
// taps a day, a time and "Book it".

export interface Person {
  name: string;
  /** The address or number as they typed it, or a masked hint ("th•••@gmail.com"). */
  email: string;
  phone: string;
}

export interface BookedCall {
  start_at: string;
  end_at: string;
  where: string;
  page_name: string;
  manage_token: string;
}

interface Slots {
  page: { name: string; duration_min: number; location_label: string; ask_phone: boolean; questions: { label: string; required: boolean }[] };
  company: { timezone: string };
  today: string;
  last_day: string;
  slots: string[];
}

interface Props {
  slug?: string;
  /** Who is booking, when we know. Nothing here is asked again. */
  person?: Person;
  /**
   * How the server recognises them: a private link ("link"), the form this browser sent earlier
   * ("remembered"), or the details typed on this page ("typed", sent along with the booking).
   */
  source?: 'link' | 'remembered' | 'typed';
  linkToken?: string;
  /** The private token of a booking being moved. */
  rescheduleToken?: string;
  /** The referral link they came in on, so whoever sent them gets the credit. */
  refCode?: string;
  onBooked?: (call: BookedCall) => void;
  /** Shown under the confirmation: whatever comes next on this page. */
  after?: ReactNode;
}

const COMPANY_ZONE = 'America/Los_Angeles';
const CHUNK_DAYS = 60;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fieldClass =
  'w-full border-0 border-b-2 border-white/50 bg-transparent px-0 py-3 text-xl font-semibold text-white outline-none transition placeholder-white/50 focus:border-white';

const noSubscribe = () => () => undefined;
const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || COMPANY_ZONE;
  } catch {
    return COMPANY_ZONE;
  }
};

/** The visitor's own time zone (the company's until the browser says otherwise). */
export const useBrowserZone = () => useSyncExternalStore(noSubscribe, browserZone, () => COMPANY_ZONE);

export const formatCall = (iso: string, zone: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) =>
  new Intl.DateTimeFormat('en-US', { timeZone: zone, ...opts }).format(new Date(iso));

const dayOf = (iso: string, zone: string) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const plainDay = (date: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...opts }).format(new Date(`${date}T12:00:00Z`));
const addDays = (date: string, by: number) => new Date(Date.parse(`${date}T12:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};
const daysIn = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
const zoneName = (zone: string) => zone.replace(/_/g, ' ').split('/').pop() ?? zone;

function allZones(current: string): string[] {
  try {
    return [...new Set([current, COMPANY_ZONE, ...Intl.supportedValuesOf('timeZone')])];
  } catch {
    return [...new Set([current, COMPANY_ZONE])];
  }
}

function calendarUrl(call: BookedCall): string {
  const stamp = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE',
    text: `${call.page_name} with TAAM`,
    dates: `${stamp(call.start_at)}/${stamp(call.end_at)}`,
    details: call.where,
  })}`;
}

const Note = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="mb-6 rounded-lg bg-taam-near-black px-4 py-3 text-sm font-semibold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]">{children}</p>
);

const CallUs = () => (
  <a href={BUSINESS.phoneHref} className="underline underline-offset-4">call {BUSINESS.phone}</a>
);

export default function TimePicker({ slug = BOOKING_PATH.split('/').pop()!, person, source = 'typed', linkToken, rescheduleToken, refCode, onBooked, after }: Props) {
  const ownZone = useBrowserZone();
  const [pickedZone, setPickedZone] = useState('');
  const zone = pickedZone || ownZone;
  const [info, setInfo] = useState<Slots | null>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [loadedTo, setLoadedTo] = useState('');
  const [failed, setFailed] = useState(false);
  const [pickedMonth, setPickedMonth] = useState('');
  const [pickedDay, setPickedDay] = useState('');
  const [time, setTime] = useState('');
  const [notice, setNotice] = useState('');
  const [booked, setBooked] = useState<BookedCall | null>(null);
  const top = useRef<HTMLDivElement>(null);

  /** Free times from `from` on, two months at a time (the most the CRM gives at once). */
  const load = useCallback(
    async (from: string, fresh: boolean) => {
      const to = addDays(from, CHUNK_DAYS);
      try {
        const res = await fetch('/api/crm/public/public_booking_slots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug, from, to, ...(rescheduleToken ? { reschedule_token: rescheduleToken } : {}) }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as Slots;
        setInfo(data);
        setSlots((old) => [...new Set([...(fresh ? [] : old), ...data.slots])].sort());
        setLoadedTo(to);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    },
    [slug, rescheduleToken]
  );

  const start = useCallback(() => load(addDays(new Date().toISOString().slice(0, 10), -1), true), [load]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set once the request answers
    void start();
  }, [start]);

  const byDay = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const slot of slots) {
      const d = dayOf(slot, zone);
      map.set(d, [...(map.get(d) ?? []), slot]);
    }
    return map;
  }, [slots, zone]);

  // Until they pick, the calendar stands on the first month and day with a free time.
  const firstDay = byDay.keys().next().value ?? '';
  const month = pickedMonth || (firstDay || info?.today || '').slice(0, 7);
  const day = byDay.has(pickedDay) && pickedDay.startsWith(month) ? pickedDay : ([...byDay.keys()].find((d) => d.startsWith(month)) ?? '');

  // Paging past what is loaded fetches the next two months.
  const monthEnd = month ? `${month}-${daysIn(month)}` : '';
  const needMore = Boolean(info && loadedTo < info.last_day && monthEnd > loadedTo);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set once the request answers
    if (needMore && !failed) void load(loadedTo, false);
  }, [needMore, failed, load, loadedTo]);

  function show(next: string) {
    setTime(next);
    // On a phone the times sit below the calendar, so bring the next screen back to the top.
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }

  if (booked) return <Booked call={booked} zone={zone} email={person?.email} after={after} />;

  if (failed && !info) {
    return (
      <div>
        <Note>We couldn&apos;t load our calendar.</Note>
        <div className="flex flex-wrap items-center gap-6">
          <button type="button" className="btn btn-solid" onClick={() => void start()}>Try again</button>
          <p className="font-semibold">Or <CallUs />.</p>
        </div>
      </div>
    );
  }

  if (!info || !month) {
    return (
      <div role="status" className="grid min-h-96 place-items-center rounded-[var(--radius-card)] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.4)]">
        <p className="font-semibold">Getting our open times…</p>
      </div>
    );
  }

  if (time) {
    return (
      <div ref={top} className="scroll-mt-24">
        <Confirm
          key={time}
          info={info}
          slug={slug}
          time={time}
          zone={zone}
          person={person}
          source={source}
          linkToken={linkToken}
          rescheduleToken={rescheduleToken}
        refCode={refCode}
          onBack={() => show('')}
          onTaken={(message) => {
            setNotice(message);
            show('');
            void start();
          }}
          onBooked={(call) => {
            setBooked(call);
            onBooked?.(call);
          }}
        />
      </div>
    );
  }

  const lead = new Date(`${month}-01T12:00:00Z`).getUTCDay();
  // Weeks that are already over are left out, so the open days sit at the top.
  const pastCells = month === info.today.slice(0, 7) ? Math.floor((lead + Number(info.today.slice(8)) - 1) / 7) * 7 : 0;
  const cells = [...Array.from({ length: lead }, () => 0), ...Array.from({ length: daysIn(month) }, (_, i) => i + 1)].slice(pastCells);
  const canPrev = month > info.today.slice(0, 7);
  const canNext = `${shiftMonth(month, 1)}-01` <= info.last_day;
  const times = byDay.get(day) ?? [];
  const arrow = 'grid h-11 w-11 place-items-center rounded-full transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white disabled:pointer-events-none disabled:opacity-30';

  return (
    <div ref={top} className="@container scroll-mt-24 text-left">
      {notice && <Note>{notice}</Note>}
      <div className="grid gap-x-12 gap-y-10 @2xl:grid-cols-[minmax(0,1fr)_15rem]">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xl font-extrabold" aria-live="polite">{plainDay(`${month}-01`, { month: 'long', year: 'numeric' })}</p>
            <div className="flex">
              <button type="button" aria-label="Previous month" disabled={!canPrev} onClick={() => setPickedMonth(shiftMonth(month, -1))} className={arrow}>
                <Arrow dir="right" className="rotate-180" />
              </button>
              <button type="button" aria-label="Next month" disabled={!canNext} onClick={() => setPickedMonth(shiftMonth(month, 1))} className={arrow}>
                <Arrow dir="right" />
              </button>
            </div>
          </div>
          <div aria-hidden="true" className="grid grid-cols-7 gap-1 text-center text-sm font-semibold text-white/85">
            {WEEKDAYS.map((w) => <span key={w} className="py-1">{w}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((n, i) => {
              if (!n) return <span key={`x${i}`} />;
              const date = `${month}-${String(n).padStart(2, '0')}`;
              const open = byDay.has(date);
              return (
                <button
                  key={date}
                  type="button"
                  disabled={!open}
                  aria-pressed={date === day}
                  aria-label={`${plainDay(date, { weekday: 'long', month: 'long', day: 'numeric' })}${open ? '' : ', no times'}`}
                  onClick={() => setPickedDay(date)}
                  className={`mx-auto grid aspect-square w-full max-w-14 place-items-center rounded-full text-lg font-bold tabular-nums transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    date === day ? 'bg-white text-taam-near-black' : open ? 'bg-white/20 hover:bg-white/35' : 'font-medium text-white/55'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <label className="mt-5 flex items-center gap-2 text-sm font-semibold">
            <span className="shrink-0">Times shown for</span>
            <select value={zone} onChange={(e) => setPickedZone(e.target.value)} className="min-w-0 cursor-pointer truncate border-b-2 border-white/50 bg-transparent py-1 font-bold outline-none focus:border-white [&>option]:text-taam-near-black">
              {allZones(zone).map((z) => <option key={z} value={z}>{z === zone ? zoneName(z) : z.replace(/_/g, ' ')}</option>)}
            </select>
          </label>
        </div>

        <div className="min-w-0">
          <p className="mb-4 text-xl font-extrabold" aria-live="polite">{day ? plainDay(day, { weekday: 'long', month: 'short', day: 'numeric' }) : 'Times'}</p>
          {times.length ? (
            <ul className="grid grid-cols-3 gap-2 @2xl:grid-cols-2">
              {times.map((slot) => (
                <li key={slot}>
                  <button
                    type="button"
                    onClick={() => { setNotice(''); show(slot); }}
                    className="w-full whitespace-nowrap rounded-full py-3 font-bold tabular-nums shadow-[inset_0_0_0_2px_#fff] transition hover:bg-white hover:text-taam-near-black focus-visible:bg-white focus-visible:text-taam-near-black focus-visible:outline-none"
                  >
                    {formatCall(slot, zone, { hour: 'numeric', minute: '2-digit' })}
                  </button>
                </li>
              ))}
            </ul>
          ) : needMore ? (
            <p role="status" className="font-semibold">Getting more times…</p>
          ) : (
            <p className="font-semibold">Nothing open this month. Try the next one, or <CallUs />.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Confirm({
  info, slug, time, zone, person, source, linkToken, rescheduleToken, refCode, onBack, onTaken, onBooked,
}: {
  info: Slots;
  slug: string;
  time: string;
  zone: string;
  person?: Person;
  source: 'link' | 'remembered' | 'typed';
  linkToken?: string;
  rescheduleToken?: string;
  refCode?: string;
  onBack: () => void;
  onTaken: (message: string) => void;
  onBooked: (call: BookedCall) => void;
}) {
  const { page } = info;
  // Only the part we don't have is asked: someone who gave just an email adds a name, nothing else.
  const known = Boolean(person?.email && (!page.ask_phone || person.phone));
  const needName = !person?.name;
  const [asking, setAsking] = useState(!known);
  // Masked hints never go in a box: only what they typed themselves on this page does.
  const [form, setForm] = useState({ name: person?.name ?? '', email: source === 'typed' ? (person?.email ?? '') : '', phone: source === 'typed' ? (person?.phone ?? '') : '' });
  const [answers, setAnswers] = useState(() => page.questions.map(() => ''));
  const [trap, setTrap] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const typed = asking || source === 'typed';
  const phone = asking ? form.phone : (person?.phone ?? '');

  async function book(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (asking && (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || (page.ask_phone && !form.phone.trim()))) {
      setError(page.ask_phone ? 'We need your name, email and phone.' : 'We need your name and an email to send the video link to.');
      return;
    }
    if (!form.name.trim()) return setError('We need your name.');
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          start: time,
          time_zone: zone,
          website: trap,
          answers,
          // Details on file stay on the server: it fills in the ones we only have a hint of.
          ...(typed ? { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() } : { name: form.name.trim(), remembered: source === 'remembered' }),
          link_token: linkToken,
          reschedule_token: rescheduleToken,
          ref_code: refCode,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; manage_token?: string; booking?: Omit<BookedCall, 'manage_token'> };
      if (res.status === 409) return onTaken('Someone just took that time. Pick another one.');
      if (!res.ok || !data.booking || !data.manage_token) throw new Error(data.error || '');
      onBooked({ ...data.booking, manage_token: data.manage_token });
    } catch (err) {
      setTrap('');
      setError((err as Error).message || 'That didn’t go through. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={book} noValidate className="relative max-w-xl text-left">
      <button type="button" onClick={onBack} className="link-line mb-6 inline-flex items-center gap-2 py-2 font-bold">
        <Arrow dir="right" className="rotate-180" /> Pick a different time
      </button>
      <h3 ref={heading} tabIndex={-1} className="display display-md outline-none">{formatCall(time, zone, { weekday: 'long', month: 'short', day: 'numeric' })}</h3>
      <p className="mt-3 text-2xl font-extrabold">{formatCall(time, zone, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })}</p>
      <p className="mt-1 font-semibold">{page.duration_min} minutes. {page.location_label}.</p>

      {asking ? (
        <div className="mt-8 grid gap-6">
          <div>
            <label className="block font-bold" htmlFor="bk-name">Your name</label>
            <input id="bk-name" autoComplete="name" maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} />
          </div>
          <div>
            <label className="block font-bold" htmlFor="bk-email">Email</label>
            <input id="bk-email" type="email" autoComplete="email" maxLength={200} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldClass} />
          </div>
          <div>
            <label className="block font-bold" htmlFor="bk-phone">Phone {!page.ask_phone && <span className="font-medium">(optional, for a text reminder)</span>}</label>
            <input id="bk-phone" type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={fieldClass} />
          </div>
        </div>
      ) : (
        <div className="mt-8 border-t-2 rule pt-6">
          {needName && (
            <div className="mb-6">
              <label className="block font-bold" htmlFor="bk-name">Your name</label>
              <input id="bk-name" autoComplete="name" maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} />
            </div>
          )}
          <p className="font-semibold">
            {needName ? 'We’ll' : `${person?.name}, we’ll`} send it to {person?.email}.{' '}
            <button type="button" onClick={() => setAsking(true)} className="underline underline-offset-4">Change</button>
          </p>
        </div>
      )}

      {page.questions.map((q, i) => (
        <div key={q.label} className="mt-6">
          <label className="block font-bold" htmlFor={`bk-q${i}`}>{q.label} {!q.required && <span className="font-medium">(optional)</span>}</label>
          <textarea id={`bk-q${i}`} rows={2} maxLength={1000} value={answers[i]} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} className={`${fieldClass} resize-none`} />
        </div>
      ))}
      <SpamTrap value={trap} onChange={setTrap} />

      <div className="mt-8">
        {error && <Note>{error}</Note>}
        <button type="submit" disabled={busy} className="btn btn-solid disabled:opacity-60">
          {busy ? 'Booking…' : rescheduleToken ? 'Move my call' : <>Book it <Arrow dir="right" /></>}
        </button>
      </div>
      <p className="mt-6 text-sm font-medium leading-relaxed text-white/90">
        We&apos;ll remind you the day before and 30 minutes before, by email{phone.trim() ? ' and text' : ''}.
        {phone.trim() && (
          <>
            {' '}Texts are only about this call. Msg &amp; data rates may apply. Reply STOP to opt out. See our{' '}
            <Link href="/terms#text-messages" target="_blank" className="underline underline-offset-2">Terms</Link> and{' '}
            <Link href="/privacy#text-messages" target="_blank" className="underline underline-offset-2">Privacy Policy</Link>.
          </>
        )}
      </p>
    </form>
  );
}

/** The page around it says "You're booked"; this says when, and what they can do about it. */
function Booked({ call, zone, email, after }: { call: BookedCall; zone: string; email?: string; after?: ReactNode }) {
  const when = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    when.current?.focus({ preventScroll: true });
    when.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, []);
  return (
    <div className="text-left">
      <p ref={when} tabIndex={-1} className="text-2xl font-extrabold outline-none md:text-4xl">{formatCall(call.start_at, zone)}</p>
      <p className="lede mt-3 max-w-lg">{call.where ? `${call.where}. ` : ''}The details are on their way to {email || 'your email'}.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href={calendarUrl(call)} target="_blank" rel="noreferrer" className="btn btn-solid">Add to Google Calendar</a>
        <Link href={`/c/booking/${call.manage_token}`} className="btn btn-ghost">Change or cancel</Link>
      </div>
      {after}
    </div>
  );
}
