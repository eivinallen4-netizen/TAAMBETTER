import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BookingShell from '@/components/booking/BookingShell';
import CallTime from '@/components/booking/CallTime';
import PickAndBook from '@/components/booking/PickAndBook';
import { bookedHere, publicOp, rememberedPerson } from '@/lib/crm-site/booking';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Pick a Time' };

/** The open calendar. Someone who already sent us a form is recognised and only picks a time. */
export default async function MeetPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ again?: string }> }) {
  const { slug } = await params;
  // A range in the past asks for the page's details without any times.
  const found = (await publicOp('public_booking_slots', { slug, from: '2000-01-01', to: '2000-01-01' })) as { page: { name: string; duration_min: number; location_label: string } } | null;
  if (!found) notFound();
  const [person, call] = await Promise.all([rememberedPerson(), bookedHere()]);

  if (call && !(await searchParams).again) {
    return (
      <BookingShell title="You’re booked." pose="wave">
        <CallTime iso={call.start_at} className="block text-2xl font-extrabold md:text-4xl" />
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <Link href={`/c/booking/${call.manage_token}`} className="btn btn-solid">Change or cancel</Link>
          <Link href={`/c/meet/${slug}?again=1`} className="link-line font-bold">Book another call</Link>
        </div>
      </BookingShell>
    );
  }
  const first = person?.name.split(/\s+/)[0];
  return (
    <PickAndBook
      title={first ? `Pick a time, ${first}.` : 'Pick a time.'}
      slug={slug}
      person={person ?? undefined}
      source={person ? 'remembered' : 'typed'}
    />
  );
}
