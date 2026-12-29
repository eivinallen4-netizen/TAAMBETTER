import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BookingShell from '@/components/booking/BookingShell';
import CallTime from '@/components/booking/CallTime';
import ManageBooking from '@/components/booking/ManageBooking';
import { BOOKING_PATH } from '@/lib/brand-email';
import { bookingInfo } from '@/lib/crm-site/booking';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Your Call' };

/** The private link in a confirmation or reminder. "?do=reschedule" opens straight on the calendar. */
export default async function BookingPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ do?: string }> }) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const b = await bookingInfo(token);
  if (!b) notFound();
  const again = b.slug ? `/c/meet/${b.slug}?again=1` : `${BOOKING_PATH}?again=1`;

  if (b.moved_to) {
    return (
      <BookingShell title="This call moved.">
        <Link href={`/c/booking/${b.moved_to}`} className="btn btn-solid">See the new time</Link>
      </BookingShell>
    );
  }
  if (b.state !== 'upcoming') {
    return (
      <BookingShell title={b.state === 'cancelled' ? 'This call is cancelled.' : 'This call already happened.'}>
        <CallTime iso={b.start_at} className={`block text-xl font-bold ${b.state === 'cancelled' ? 'line-through' : ''}`} />
        <Link href={again} className="btn btn-solid mt-8">Pick another time</Link>
      </BookingShell>
    );
  }
  return (
    <BookingShell title="Your call." pose="wave">
      <ManageBooking token={token} slug={b.slug} startAt={b.start_at} where={b.where} person={b.person} canMove={b.can_move} startMoving={query.do === 'reschedule'} />
    </BookingShell>
  );
}
