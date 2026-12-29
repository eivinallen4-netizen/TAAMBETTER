'use client';

import { useState } from 'react';
import CallTime from '@/components/booking/CallTime';
import CountOpen from '@/components/booking/CountOpen';
import TimePicker, { type Person } from '@/components/booking/TimePicker';
import Mascot from '@/components/editorial/Mascot';

// The "pick a time" block on a setter's private /call/[token] page. The calendar sits right here and
// already knows the prospect's name, email and phone, so they only pick a time.

interface Props {
  token: string;
  initial: { callStart: string | null } | null;
  slug?: string;
  person?: Person;
}

export default function CallBooking({ token, initial, slug, person }: Props) {
  const [booked, setBooked] = useState(false);

  if (initial) {
    return (
      <div className="grid items-center gap-10 md:grid-cols-[1.4fr_1fr]">
        <CountOpen token={token} />
        <div>
          <p className="eyebrow mb-6">See you there</p>
          <h2 className="display display-lg">
            You&apos;re <span className="outline-type">booked.</span>
          </h2>
          {initial.callStart && <CallTime iso={initial.callStart} className="mt-8 block text-2xl font-extrabold tracking-tight md:text-3xl" />}
          <p className="lede mt-6 max-w-xl">The video call link is in your email. Need a different time? Use the link in that same email.</p>
        </div>
        <div className="flex justify-center md:justify-end">
          <Mascot pose="wave" size={320} className="h-auto w-56 md:w-72" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <CountOpen token={token} />
      {booked ? (
        <h2 className="display display-lg mb-8">
          You&apos;re <span className="outline-type">booked.</span>
        </h2>
      ) : (
        <>
          <p className="eyebrow mb-6">Video call · 30 minutes</p>
          <h2 className="display display-lg mb-10">
            Pick a <span className="outline-type">time.</span>
          </h2>
        </>
      )}
      <TimePicker slug={slug} person={person} source="link" linkToken={token} onBooked={() => setBooked(true)} />
    </div>
  );
}
