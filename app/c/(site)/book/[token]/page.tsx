import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import BookingShell from '@/components/booking/BookingShell';
import CallTime from '@/components/booking/CallTime';
import CountOpen from '@/components/booking/CountOpen';
import PickAndBook from '@/components/booking/PickAndBook';
import { BOOKING_PATH } from '@/lib/brand-email';
import { BUSINESS } from '@/lib/business';
import { bookedHere, linkInfo } from '@/lib/crm-site/booking';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Pick a Time' };

/**
 * One person's private booking link: the calendar already knows who they are. "?preview=1" is staff
 * looking (not counted, can't book); "?seen=1" means the page before this one counted the visit.
 */
export default async function BookPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ preview?: string; seen?: string }> }) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const link = await linkInfo(token);
  // A dead link still gets them to the calendar.
  if (!link) redirect(BOOKING_PATH);
  const preview = query.preview === '1';
  const counter = !preview && query.seen !== '1' && <CountOpen token={token} />;

  if (link.booked) {
    const mine = await bookedHere();
    const manage = mine && mine.start_at === link.call_start ? mine.manage_token : '';
    return (
      <BookingShell title="You’re booked." pose="wave">
        {counter}
        {link.call_start && <CallTime iso={link.call_start} className="block text-2xl font-extrabold md:text-4xl" />}
        {manage ? (
          <Link href={`/c/booking/${manage}`} className="btn btn-solid mt-8">Change or cancel</Link>
        ) : (
          <p className="lede mt-4 max-w-lg">Need a different time? Use the link in your confirmation email, or <a href={BUSINESS.phoneHref} className="underline underline-offset-4">call {BUSINESS.phone}</a>.</p>
        )}
      </BookingShell>
    );
  }
  return (
    <PickAndBook
      title={link.first_name ? `Pick a time, ${link.first_name}.` : 'Pick a time.'}
      above={
        <>
          {counter}
          {preview && <p className="mb-8 rounded-lg bg-taam-near-black px-4 py-3 text-sm font-semibold">Preview: this is what they see. Your visit isn&apos;t counted, and booking is off.</p>}
        </>
      }
      slug={link.slug}
      person={link.known}
      source="link"
      linkToken={preview ? undefined : token}
    />
  );
}
