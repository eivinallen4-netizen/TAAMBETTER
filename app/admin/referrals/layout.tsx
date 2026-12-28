import { crm } from '@/crm';

// The referral program (lib/crm-site/referrals), shown inside the CRM's menu and behind its
// sign-in screen. Owner and admins only: the operations check that; the page also says so.
export const dynamic = 'force-dynamic';

export default crm.AdminFrame;
