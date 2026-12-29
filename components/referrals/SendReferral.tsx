'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import Arrow from '@/components/editorial/Arrow';
import SignIn from '@/components/referrals/SignIn';
import { REFERRAL } from '@/lib/referrals/program';

const DRAFT = 'taam_ref_draft';

/** Google sign-in leaves the site, so what they typed waits in this tab until they are back. */
const draft = {
  save: (who: string) => { try { sessionStorage.setItem(DRAFT, who); } catch { /* private mode: they type it again */ } },
  take: () => {
    try {
      const who = sessionStorage.getItem(DRAFT) ?? '';
      sessionStorage.removeItem(DRAFT);
      return who;
    } catch {
      return '';
    }
  },
};

export const referralText = (url: string) =>
  `Hey, if you want help with your marketing, talk to TAAM. Pick a time here: ${url} (They pay me if you sign with them, just so you know.)`;

export function CopyButton({ text, label, solid = false }: { text: string; label: string; solid?: boolean }) {
  const [done, setDone] = useState('');
  return (
    <button
      type="button"
      className={`btn ${solid ? 'btn-solid' : 'btn-ghost'} !px-5 !py-3`}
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

/**
 * Sending a referral, start to finish, in one spot: say who it is, get their booking link. Signing in
 * happens in the middle, right here, and only the first time.
 */
export default function SendReferral({ google, site, onDashboard = false }: { google: boolean; site: string; onDashboard?: boolean }) {
  const router = useRouter();
  const [who, setWho] = useState('');
  const [step, setStep] = useState<'ask' | 'signin' | 'link'>('ask');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const result = useRef<HTMLParagraphElement>(null);

  const make = useCallback(async (label: string) => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/referrals/links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label }) });
      if (res.status === 401) {
        draft.save(label);
        setStep('signin');
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; link?: { code: string } };
      if (!res.ok || !data.link) throw new Error(data.error);
      draft.take();
      setUrl(`${site}/r/${data.link.code}`);
      setStep('link');
      if (onDashboard) router.refresh();
    } catch (err) {
      setStep('ask');
      setError((err as Error).message || 'That didn’t go through. Try again.');
    } finally {
      setBusy(false);
    }
  }, [onDashboard, router, site]);

  // Back from Google: finish what they started.
  useEffect(() => {
    if (!onDashboard) return;
    const waiting = draft.take();
    if (!waiting) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the draft lives in the browser only
    setWho(waiting);
    void make(waiting);
  }, [make, onDashboard]);

  useEffect(() => {
    if (step === 'link') result.current?.focus();
  }, [step]);

  if (step === 'link') {
    return (
      <div className="max-w-xl text-left">
        <p ref={result} tabIndex={-1} className="text-2xl font-extrabold outline-none md:text-3xl">Send this to {who.trim()}.</p>
        <p className="mt-4 break-all text-xl font-bold">{url.replace(/^https?:\/\/(www\.)?/, '')}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`sms:?&body=${encodeURIComponent(referralText(url))}`} className="btn btn-solid !px-5 !py-3 md:hidden">Text it</a>
          <CopyButton text={url} label="Copy link" />
          <CopyButton text={referralText(url)} label="Copy a message" />
        </div>
        <p className="mt-6 font-medium">It opens our calendar. They pick a time and they’re booked.</p>
        <p className="mt-6 flex flex-wrap gap-x-8 gap-y-3 font-bold">
          <button type="button" className="link-line" onClick={() => { setWho(''); setStep('ask'); }}>Send someone else</button>
          {!onDashboard && <Link href={REFERRAL.paths.dashboard} className="link-line">See your referrals</Link>}
        </p>
      </div>
    );
  }

  if (step === 'signin') {
    return (
      <div className="max-w-md text-left">
        <p className="mb-6 text-xl font-extrabold">Sign in so we know who to pay.</p>
        <SignIn google={google} onDone={() => make(who.trim())} />
        <button type="button" className="link-line mt-6 font-bold" onClick={() => { draft.take(); setStep('ask'); }}>Back</button>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="max-w-xl text-left"
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        if (!who.trim()) return setError('Tell us who it is. A name or a business works.');
        void make(who.trim());
      }}
    >
      <label className="block text-xl font-extrabold" htmlFor="send-who">Who are you sending?</label>
      <input
        id="send-who"
        autoComplete="off"
        maxLength={60}
        value={who}
        onChange={(e) => { setWho(e.target.value); setError(''); }}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'send-error' : undefined}
        className="w-full border-0 border-b-2 border-white/50 bg-transparent px-0 py-3 text-xl font-semibold text-white outline-none transition placeholder-white/60 focus:border-white"
        placeholder="Mike’s HVAC"
      />
      {error && <p id="send-error" role="alert" className="mt-4 rounded-lg bg-taam-near-black px-4 py-3 text-sm font-semibold text-white">{error}</p>}
      <button type="submit" disabled={busy} className="btn btn-solid mt-6 disabled:opacity-60">
        {busy ? 'One second…' : <>Get their booking link <Arrow dir="right" /></>}
      </button>
    </form>
  );
}
