import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { currentAccount } from '@/lib/referrals/auth';
import { REFERRAL } from '@/lib/referrals/program';
import { loadDashboard } from '@/lib/referrals/store';
import { SITE_URL } from '@/lib/site-url';
import DashboardView from './DashboardView';

export const metadata: Metadata = { title: 'Your Referrals', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function ReferDashboard() {
  const account = await currentAccount();
  if (!account) redirect(REFERRAL.paths.login);
  const { name, email, phone, payout_method, status } = account;
  return <DashboardView account={{ name, email, phone, payout_method, status }} data={await loadDashboard(account)} site={SITE_URL} />;
}
