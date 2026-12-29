import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import BookingShell from '@/components/booking/BookingShell';
import CallTime from '@/components/booking/CallTime';
import { bookedHere, rememberedPerson } from '@/lib/crm-site/booking';
import { findLink, firstName } from '@/lib/referrals/store';
import ReferredBooking from './ReferredBooking';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pick a Time With TAAM',
  description: 'Someone you know thinks we can help your business. Pick a time to talk.',
  robots: { index: false, follow: false },
};

/** Where a referral link lands: the calendar. A dead link just goes home. */
export default async function ReferralLanding({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ again?: string }> }) {
  const link = await findLink((await params).code.toLowerCase());
  if (!link) redirect('/');
  const [person, call] = await Promise.all([rememberedPerson(), bookedHere()]);
  if (call && !(await searchParams).again) {
    return (
      <BookingShell title="You’re booked." pose="wave">
        <CallTime iso={call.start_at} className="block text-2xl font-extrabold md:text-4xl" />
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <Link href={`/c/booking/${call.manage_token}`} className="btn btn-solid">Change or cancel</Link>
          <Link href={`/r/${link.code}?again=1`} className="link-line font-bold">Book another call</Link>
        </div>
      </BookingShell>
    );
  }
  return <ReferredBooking code={link.code} from={firstName(link.account.name) || 'A friend'} person={person ?? undefined} source={person ? 'remembered' : 'typed'} />;
}
