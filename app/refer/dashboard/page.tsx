import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { linkInfo, rememberedPhone, upcomingCallFor } from '@/lib/crm-site/booking';
import { currentAccount, googleConfigured } from '@/lib/referrals/auth';
import { REFERRAL } from '@/lib/referrals/program';
import { loadDashboard } from '@/lib/referrals/store';
import { SITE_URL } from '@/lib/site-url';
import DashboardView from './DashboardView';

export const metadata: Metadata = { title: 'Your Referrals', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function ReferDashboard() {
  const account = await currentAccount();
  if (!account) redirect(REFERRAL.paths.login);
  const { name, email, payout_method, status } = account;
  const [data, call, typedPhone] = await Promise.all([loadDashboard(account), upcomingCallFor(email), account.phone ? '' : rememberedPhone(email)]);
  const token = data.own && !data.own.booked && !call ? data.own.booking_url.split('/c/book/')[1] : '';
  const link = token ? await linkInfo(token) : null;
  return (
    <DashboardView
      account={{ name, email, phone: account.phone, payout_method, status }}
      typedPhone={typedPhone}
      data={data}
      call={call}
      booking={link && !link.booked ? { token: link.token, slug: link.slug, person: link.known } : null}
      site={SITE_URL}
      google={googleConfigured()}
    />
  );
}
