'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import Arrow from '@/components/editorial/Arrow';
import { REFERRAL } from '@/lib/referrals/program';

const never = () => () => {};
const signedIn = () => document.cookie.split('; ').some((c) => c.startsWith('taam_ref_in='));

/** The slim strip on top of the homepage: the program in one line, and the way back in. */
export default function ReferralBar() {
  // The server can't see who is signed in without making the homepage dynamic, so it draws "Log in" first.
  const isIn = useSyncExternalStore(never, signedIn, () => false);
  return (
    <div className="bg-taam-near-black text-white">
      <div className="gutter flex h-10 items-center justify-between gap-4 text-[0.8rem] font-semibold md:text-sm">
        <Link href={REFERRAL.paths.page} className="link-line min-w-0 truncate">
          <span className="hidden sm:inline">Know a business that needs us? </span>Send a client, get 20% <Arrow />
        </Link>
        <Link href={isIn ? REFERRAL.paths.dashboard : REFERRAL.paths.login} className="link-line shrink-0">
          {isIn ? 'Your referrals' : 'Log in'}
        </Link>
      </div>
    </div>
  );
}
