'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import SmsConsent from '@/app/components/SmsConsent';
import { isPlausiblePhone } from '@/app/lib/cta';
import Arrow from '@/components/editorial/Arrow';
import Mascot from '@/components/editorial/Mascot';
import ProductPicker from '@/components/referrals/ProductPicker';
import SignIn from '@/components/referrals/SignIn';
import { BOOKING_PATH } from '@/lib/brand-email';
import { BUSINESS } from '@/lib/business';

const inputClass =
  'w-full px-0 py-3 bg-transparent border-0 border-b-2 border-white/50 focus:border-white outline-none text-white text-xl font-semibold placeholder-white/50 transition';

const FIELDS = [
  { key: 'name', label: 'Your name', type: 'text', auto: 'name', placeholder: 'Jane Smith' },
  { key: 'business_name', label: 'Business name', type: 'text', auto: 'organization', placeholder: 'Your Business' },
  { key: 'email', label: 'Email', type: 'email', auto: 'email', placeholder: 'jane@business.com' },
  { key: 'phone', label: 'Phone', type: 'tel', auto: 'tel', placeholder: '(555) 123-4567' },
] as const;

export default function ReferralForm({ code, from, products: picked, google }: { code: string; from: string; products: string[]; google: boolean }) {
  const [form, setForm] = useState({ name: '', business_name: '', email: '', phone: '', message: '', company_fax: '' });
  const [products, setProducts] = useState(picked);
  const [sms, setSms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ booking: string } | null>(null);
  const openedAt = useRef(0);

  // Counts the open and remembers who sent them, from a real browser only.
  useEffect(() => {
    openedAt.current = Date.now();
    fetch('/api/referrals/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) }).catch(() => undefined);
  }, [code]);

  const ready = form.name.trim() && form.business_name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) && isPlausiblePhone(form.phone);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !ready) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/referrals/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, products, code, sms_consent: sms, elapsed_ms: Date.now() - openedAt.current }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; booking_url?: string };
      if (!res.ok) throw new Error(data.error);
      setDone({ booking: data.booking_url?.startsWith('/c/book/') ? data.booking_url : BOOKING_PATH });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError((err as Error).message || 'Something went wrong sending that. Mind trying again?');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section className="tone-orange">
        <div className="gutter grid min-h-svh grid-cols-12 items-center gap-x-6 gap-y-16 pt-28 pb-20">
          <div className="col-span-12 lg:col-span-7">
            <Mascot pose="phone" size={256} className="mascot-pop mb-8 h-36 w-auto md:h-48" />
            <h1 className="display display-lg">Now pick a time.</h1>
            <p className="lede mt-6 max-w-lg">30 minutes, on video. We&apos;ll show you what we&apos;d do first for {form.business_name.trim()}.</p>
            <Link href={done.booking} className="btn btn-solid mt-8">Book your call <Arrow dir="right" /></Link>
            <p className="mt-8 font-semibold">Rather talk now? <a href={BUSINESS.phoneHref} className="underline underline-offset-4">Call {BUSINESS.phone}</a>.</p>
          </div>
          <div className="col-span-12 border-t-2 rule pt-12 lg:col-span-4 lg:col-start-9 lg:border-t-0 lg:pt-0">
            <h2 className="display display-sm mb-4">Make your account</h2>
            <p className="mb-8 font-medium leading-snug">Come back to pick your time later, and get paid when you send us someone too.</p>
            <SignIn google={google} email={form.email.trim()} name={form.name.trim()} />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="tone-orange">
      <div className="gutter grid grid-cols-12 gap-x-6 gap-y-12 pt-28 pb-20 md:pt-36 md:pb-28">
        <div className="col-span-12 lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <h1 className="display display-lg break-words">{from} sent you.</h1>
            <p className="lede mt-6 max-w-md">Good. Tell us where to reach you, then pick a time to talk. Takes a minute.</p>
            <Mascot pose="wave" size={288} priority className="mascot-pop mt-10 hidden h-auto w-72 lg:block" />
          </div>
        </div>
        <form onSubmit={submit} noValidate className="col-span-12 lg:col-span-6 lg:col-start-7">
          <ProductPicker legend="What do you need?" value={products} onChange={setProducts} />
          {/* Hidden from people; only bots fill it. */}
          <div aria-hidden="true" className="sr-only">
            <label htmlFor="rf-fax">Company fax</label>
            <input id="rf-fax" tabIndex={-1} autoComplete="off" value={form.company_fax} onChange={(e) => setForm({ ...form, company_fax: e.target.value })} />
          </div>
          <div className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.key}>
                <label className="block font-bold" htmlFor={`rf-${f.key}`}>{f.label}</label>
                <input id={`rf-${f.key}`} type={f.type} autoComplete={f.auto} required value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className={inputClass} placeholder={f.placeholder} />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="block font-bold" htmlFor="rf-message">Anything we should know? <span className="font-medium opacity-80">(optional)</span></label>
              <textarea id="rf-message" rows={2} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={`${inputClass} resize-none`} placeholder="More booked jobs, a new website…" />
            </div>
          </div>
          <SmsConsent id="rf-sms" checked={sms} onChange={setSms} />
          {error && <p role="alert" className="mt-6 rounded-lg bg-taam-near-black px-4 py-3 text-sm font-semibold">{error}</p>}
          <button type="submit" disabled={!ready || busy} className="btn btn-solid mt-8 disabled:opacity-50 disabled:pointer-events-none">
            {busy ? 'Sending…' : <>Send it and pick a time <Arrow dir="right" /></>}
          </button>
          <p className="mt-8 max-w-xl text-sm font-medium leading-relaxed text-white/90">
            We pay {from === 'A friend' ? 'the person who sent you' : from} if you sign with us. It never changes your price. They can see your business name and whether
            you booked, signed or paid, and what they earned. By sending this you agree to our{' '}
            <Link href="/terms" target="_blank" className="underline underline-offset-2">Terms</Link> and{' '}
            <Link href="/privacy" target="_blank" className="underline underline-offset-2">Privacy Policy</Link>.
          </p>
        </form>
      </div>
    </section>
  );
}
