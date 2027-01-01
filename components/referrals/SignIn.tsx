'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Arrow from '@/components/editorial/Arrow';
import { REFERRAL } from '@/lib/referrals/program';

/** A box you can't miss and a button a thumb can't miss, one under the other. */
export const bigField =
  'block w-full rounded-2xl border-0 bg-white px-5 py-5 text-center text-xl font-bold text-taam-near-black outline-none placeholder-black/55 focus-visible:ring-4 focus-visible:ring-taam-near-black';
export const bigButton =
  'btn w-full justify-center bg-taam-near-black !py-6 text-white hover:bg-white hover:text-taam-near-black disabled:opacity-60';

/** Google's own mark, in its own colors, as their sign-in rules ask. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

interface SignInProps {
  google: boolean;
  /** Filled in when we already know them (they just sent the form). */
  email?: string;
  name?: string;
  /** Google sent them back without signing in. */
  problem?: boolean;
  /** Stay on this page after an email sign-in, and carry on. Without it they go to their dashboard. */
  onDone?: () => void;
}

/** Two ways in: Google, or a 6-digit code by email. The first sign-in makes the account. */
export default function SignIn({ google, email: knownEmail = '', name = '', problem = false, onDone }: SignInProps) {
  const router = useRouter();
  const [email, setEmail] = useState(knownEmail);
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(problem ? 'Google didn’t sign you in. Try again, or use your email.' : '');

  async function post(path: string, body: object): Promise<boolean> {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) return true;
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? 'Something went wrong. Try again.');
    } catch {
      setError('We couldn’t reach the server. Try again.');
    } finally {
      setBusy(false);
    }
    return false;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!sent) {
      if (await post('/api/referrals/code', { email })) setSent(true);
    } else if (await post('/api/referrals/verify', { email, code, name })) {
      if (onDone) return onDone();
      router.push(REFERRAL.paths.dashboard);
      router.refresh();
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl text-center">
      {google && !sent && (
        <>
          {/* A plain link: it leaves the site for Google. */}
          <a href="/api/referrals/google" className="btn btn-solid w-full justify-center !py-6">
            <GoogleMark /> Continue with Google
          </a>
          <p className="my-5 flex items-center gap-4 text-sm font-semibold text-white/85 before:h-[2px] before:flex-1 before:bg-white/30 after:h-[2px] after:flex-1 after:bg-white/30">
            or use your email
          </p>
        </>
      )}
      <form onSubmit={submit} noValidate>
        {!sent ? (
          <>
            <label className="sr-only" htmlFor="ref-email">Email</label>
            <input id="ref-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={bigField} placeholder="Your email" />
          </>
        ) : (
          <>
            <label className="mb-3 block text-xl font-extrabold" htmlFor="ref-code">6-digit code</label>
            <input
              id="ref-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              required
              maxLength={7}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={`${bigField} !text-3xl tracking-[0.3em] tabular-nums`}
              placeholder="000000"
            />
            <p className="mt-3 text-sm font-semibold text-white/85">
              We sent it to {email}. It works for 10 minutes.{' '}
              <button type="button" className="py-2 underline underline-offset-2" onClick={() => { setSent(false); setCode(''); setError(''); }}>
                Use a different email
              </button>
            </p>
          </>
        )}
        {error && <p role="alert" className="mt-4 rounded-lg bg-taam-near-black px-4 py-3 text-sm font-semibold">{error}</p>}
        <button type="submit" disabled={busy || (sent ? code.replace(/\D/g, '').length !== 6 : !email.trim())} className={`${bigButton} mt-3 disabled:pointer-events-none`}>
          {busy ? 'One second…' : sent ? <>Sign in <Arrow dir="right" /></> : 'Email me a code'}
        </button>
      </form>
    </div>
  );
}
