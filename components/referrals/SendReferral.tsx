'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import Arrow from '@/components/editorial/Arrow';
import SignIn, { bigButton, bigField } from '@/components/referrals/SignIn';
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
      className={`btn ${solid ? 'btn-solid' : 'btn-ghost'} justify-center !px-4 !py-4`}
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
  const box = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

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

  // Each step takes the spot of the last one, so keep it in the middle of the screen.
  useEffect(() => {
    if (step === 'link') result.current?.focus({ preventScroll: true });
    if (moved.current) box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    moved.current = step !== 'ask';
  }, [step]);

  if (step === 'link') {
    return (
      <div ref={box} className="mx-auto max-w-xl text-center">
        <p ref={result} tabIndex={-1} className="break-words text-2xl font-extrabold outline-none md:text-3xl">Send this to {who.trim()}.</p>
        <p className="mt-4 break-all rounded-2xl bg-white px-4 py-5 text-lg font-bold text-taam-near-black">{url.replace(/^https?:\/\/(www\.)?/, '')}</p>
        <a href={`sms:?&body=${encodeURIComponent(referralText(url))}`} className="btn mt-3 w-full justify-center bg-taam-near-black text-white md:hidden">Text it</a>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <CopyButton text={url} label="Copy link" />
          <CopyButton text={referralText(url)} label="Copy a text" />
        </div>
        <p className="mt-6 font-medium">It opens our calendar. They pick a time and they’re booked.</p>
        <p className="mt-4 flex flex-wrap justify-center gap-x-8 font-bold [&>*]:py-3">
          <button type="button" className="link-line" onClick={() => { setWho(''); setStep('ask'); }}>Send someone else</button>
          {!onDashboard && <Link href={REFERRAL.paths.dashboard} className="link-line">See your referrals</Link>}
        </p>
      </div>
    );
  }

  if (step === 'signin') {
    return (
      <div ref={box} className="mx-auto max-w-xl text-center">
        <p className="mb-5 text-2xl font-extrabold">Sign in so we know who to pay.</p>
        <SignIn google={google} onDone={() => make(who.trim())} />
        <button type="button" className="link-line mt-3 py-3 font-bold" onClick={() => { draft.take(); setStep('ask'); }}>Back</button>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="mx-auto max-w-xl text-center"
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        if (!who.trim()) return setError('Tell us who it is. A name or a business works.');
        void make(who.trim());
      }}
    >
      <label className="mb-4 block text-2xl font-extrabold md:text-3xl" htmlFor="send-who">Who are you sending?</label>
      <input
        id="send-who"
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="go"
        maxLength={60}
        value={who}
        onChange={(e) => { setWho(e.target.value); setError(''); }}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'send-error' : undefined}
        className={bigField}
        placeholder="Name or business"
      />
      {error && <p id="send-error" role="alert" className="mt-4 rounded-lg bg-taam-near-black px-4 py-3 text-sm font-semibold text-white">{error}</p>}
      <button type="submit" disabled={busy} className={`${bigButton} mt-3`}>
        {busy ? 'One second…' : <>Get their booking link <Arrow dir="right" /></>}
      </button>
    </form>
  );
}
