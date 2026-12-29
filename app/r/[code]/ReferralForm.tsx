'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import SmsConsent from '@/app/components/SmsConsent';
import { isPlausiblePhone } from '@/app/lib/cta';
import SpamTrap from '@/components/SpamTrap';
import PickAndBook from '@/components/booking/PickAndBook';
import Arrow from '@/components/editorial/Arrow';
import Mascot from '@/components/editorial/Mascot';
import ProductPicker from '@/components/referrals/ProductPicker';
import SignIn from '@/components/referrals/SignIn';
import { useMyDetails } from '@/components/referrals/useMyDetails';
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
  // Signed in? Their details are already in the boxes.
  useMyDetails((me) => setForm((f) => ({ ...f, name: f.name || me.name || '', email: f.email || me.email || '', phone: f.phone || me.phone || '' })));
  const [products, setProducts] = useState(picked);
  const [sms, setSms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ token?: string } | null>(null);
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
      // An answer of 422 is the spam check. Empty its hidden box so sending again works.
      if (res.status === 422) setForm((f) => ({ ...f, company_fax: '' }));
      if (!res.ok) throw new Error(data.error);
      setDone({ token: data.booking_url?.split('/c/book/')[1] });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError((err as Error).message || 'Something went wrong sending that. Mind trying again?');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    const person = { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() };
    return (
      <PickAndBook
        title="Now pick a time."
        person={person}
        linkToken={done.token}
        below={<p className="mt-10 font-semibold">Rather talk now? <a href={BUSINESS.phoneHref} className="underline underline-offset-4">Call {BUSINESS.phone}</a>.</p>}
        after={
          <div className="mt-14 border-t-2 rule pt-10">
            <h2 className="display display-sm mb-4">Keep it all in one place.</h2>
            <p className="mb-8 max-w-md font-medium leading-snug">Make your account to see your call, and get paid when you send us someone too.</p>
            <SignIn google={google} email={person.email} name={person.name} />
          </div>
        }
      />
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
          <SpamTrap value={form.company_fax} onChange={(company_fax) => setForm({ ...form, company_fax })} />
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
