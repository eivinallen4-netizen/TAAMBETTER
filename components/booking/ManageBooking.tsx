'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BUSINESS } from '@/lib/business';
import CallTime from './CallTime';
import TimePicker, { type Person } from './TimePicker';

interface Props {
  token: string;
  slug: string;
  startAt: string;
  where: string;
  person: Person;
  canMove: boolean;
  startMoving: boolean;
}

/** Their booked call: see it, move it or cancel it. */
export default function ManageBooking({ token, slug, startAt, where, person, canMove, startMoving }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<'view' | 'move' | 'cancel'>(startMoving && canMove ? 'move' : 'view');
  const [moved, setMoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function cancel() {
    setBusy(true);
    setError('');
    const res = await fetch('/api/crm/public/public_cancel_booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    }).catch(() => null);
    if (res?.ok) router.refresh();
    else {
      setError(`That didn’t go through. Try again, or call ${BUSINESS.phone}.`);
      setBusy(false);
    }
  }

  return (
    <div>
      {moved && <h2 className="display display-md mb-6">Your new time.</h2>}
      {!moved && (
        <div className={mode === 'move' ? 'mb-10 border-b-2 rule pb-6' : ''}>
          <CallTime iso={startAt} className={mode === 'move' ? 'block text-lg font-bold' : 'block text-2xl font-extrabold md:text-4xl'} />
          {mode !== 'move' && where && <p className="lede mt-3">{where}.</p>}
          {mode === 'move' && (
            <button type="button" onClick={() => setMode('view')} className="mt-2 font-semibold underline underline-offset-4">Keep this time</button>
          )}
        </div>
      )}
      {mode === 'move' && <TimePicker slug={slug} rescheduleToken={token} source="link" person={person} onBooked={() => setMoved(true)} />}
      {mode === 'view' && (
        <div className="mt-8 flex flex-wrap gap-3">
          {canMove && <button type="button" onClick={() => setMode('move')} className="btn btn-solid">Pick a new time</button>}
          <button type="button" onClick={() => setMode('cancel')} className="btn btn-ghost">Cancel my call</button>
        </div>
      )}
      {mode === 'cancel' && (
        <div className="mt-8">
          <p className="mb-6 text-xl font-bold">Cancel this call for good?</p>
          {error && <p role="alert" className="mb-6 rounded-lg bg-taam-near-black px-4 py-3 text-sm font-semibold">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={busy} onClick={cancel} className="btn btn-solid disabled:opacity-60">{busy ? 'Cancelling…' : 'Yes, cancel it'}</button>
            <button type="button" disabled={busy} onClick={() => setMode('view')} className="btn btn-ghost">Keep it</button>
          </div>
        </div>
      )}
    </div>
  );
}
