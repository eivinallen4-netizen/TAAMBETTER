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
      <div className="gutter grid min-h-svh grid-cols-12 items-center gap-x-6 gap-y-10 pt-28 pb-16">
        <div className="col-span-12 lg:col-span-6">
          <h1 className="display display-lg">Log in or join.</h1>
          <p className="lede mt-6 max-w-md">
            One step for both. New here? Signing in makes your account.{' '}
            <Link href={REFERRAL.paths.page} className="underline underline-offset-4">See how it pays</Link>.
          </p>
          <Mascot pose="wave" size={288} priority className="mascot-pop mt-10 hidden h-auto w-72 lg:block" />
        </div>
        <div className="col-span-12 lg:col-span-5 lg:col-start-8">
          <SignIn google={googleConfigured()} problem={Boolean(problem)} />
        </div>
      </div>
    </section>
  );
}
