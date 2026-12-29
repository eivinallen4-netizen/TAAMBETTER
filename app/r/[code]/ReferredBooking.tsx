'use client';

import Link from 'next/link';
import { useEffect, type ComponentProps } from 'react';
import PickAndBook from '@/components/booking/PickAndBook';
import { BUSINESS } from '@/lib/business';

/** A referral link opens right on the calendar. Booking a time is what makes them a lead. */
export default function ReferredBooking({ code, from, ...picker }: { code: string; from: string } & Pick<ComponentProps<typeof PickAndBook>, 'person' | 'source'>) {
  // Counts the open and remembers who sent them, from a real browser only.
  useEffect(() => {
    fetch('/api/referrals/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) }).catch(() => undefined);
  }, [code]);

  return (
    <PickAndBook
      {...picker}
      refCode={code}
      title={<>{from} sent you. Pick a time.</>}
      below={
        <p className="mt-12 max-w-xl text-sm font-medium leading-relaxed text-white/90">
          We pay {from === 'A friend' ? 'the person who sent you' : from} if you sign with us. It never changes your price. They can see
          whether you booked, signed or paid, and what they earned. By booking you agree to our{' '}
          <Link href="/terms" target="_blank" className="underline underline-offset-2">Terms</Link> and{' '}
          <Link href="/privacy" target="_blank" className="underline underline-offset-2">Privacy Policy</Link>. Rather talk now?{' '}
          <a href={BUSINESS.phoneHref} className="underline underline-offset-2">Call {BUSINESS.phone}</a>.
        </p>
      }
    />
  );
}
