import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { googleConfigured } from '@/lib/referrals/auth';
import { findLink, firstName } from '@/lib/referrals/store';
import ReferralForm from './ReferralForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'You Got Referred to TAAM',
  description: 'Someone you know thinks we can help your business. Tell us what you need and pick a time to talk.',
  robots: { index: false, follow: false },
};

/** Where a referral link lands. A dead link just goes home. */
export default async function ReferralLanding({ params }: { params: Promise<{ code: string }> }) {
  const link = await findLink((await params).code.toLowerCase());
  if (!link) redirect('/');
  return <ReferralForm code={link.code} from={firstName(link.account.name) || 'A friend'} products={link.products} google={googleConfigured()} />;
}
