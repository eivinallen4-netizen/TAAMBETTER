import { currentAccount, refDb } from '@/lib/referrals/auth';
import { cleanProducts } from '@/lib/referrals/program';
import { createLink } from '@/lib/referrals/store';

/** Makes a referral link for the signed-in person, with the products they picked. */
export async function POST(request: Request) {
  const account = await currentAccount();
  if (!account) return Response.json({ error: 'Sign in again.' }, { status: 401 });
  if (account.status !== 'active') return Response.json({ error: 'Your account is paused. Call us and we’ll sort it out.' }, { status: 403 });
  if (!account.name) return Response.json({ error: 'Add your name first.' }, { status: 400 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const label = typeof body.label === 'string' ? body.label.trim().slice(0, 60) : '';
  const link = await createLink(await refDb(), account, label, cleanProducts(body.products));
  if (!link) return Response.json({ error: 'You’ve hit 50 links. Reuse one of them.' }, { status: 400 });
  return Response.json({ link });
}
