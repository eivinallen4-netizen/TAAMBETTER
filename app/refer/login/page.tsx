import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import Mascot from '@/components/editorial/Mascot';
import SignIn from '@/components/referrals/SignIn';
import { currentAccount, googleConfigured } from '@/lib/referrals/auth';
import { REFERRAL } from '@/lib/referrals/program';

export const metadata: Metadata = { title: 'Referral Program Log In', robots: { index: false, follow: true } };

export default async function ReferLogin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await currentAccount()) redirect(REFERRAL.paths.dashboard);
  const { problem } = await searchParams;
  return (
    <section className="tone-orange">
      <div className="gutter mx-auto grid min-h-svh max-w-xl content-center items-center gap-x-16 gap-y-8 pt-24 pb-12 lg:max-w-none lg:grid-cols-2">
        <div className="text-center lg:text-left">
          <h1 className="display display-lg">Log in or join.</h1>
          <Mascot pose="wave" size={288} priority className="mascot-pop mt-10 hidden h-auto w-72 lg:block" />
        </div>
        <div>
          <SignIn google={googleConfigured()} problem={Boolean(problem)} />
          <p className="mt-6 text-center font-semibold">
            New here? Signing in makes your account.{' '}
            <Link href={REFERRAL.paths.page} className="whitespace-nowrap underline underline-offset-4">See how it pays</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
