import { isPlausiblePhone } from '@/app/lib/cta';
import { currentAccount, refDb } from '@/lib/referrals/auth';
import { PAYOUT_METHODS } from '@/lib/referrals/program';

/** The person's own details: name, phone and how they want to be paid. Never bank details. */
export async function POST(request: Request) {
  const account = await currentAccount();
  if (!account) return Response.json({ error: 'Sign in again.' }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
  const method = PAYOUT_METHODS.find((m) => m.value === body.payout_method)?.value;
  if (!name) return Response.json({ error: 'We need your name.' }, { status: 400 });
  if (!isPlausiblePhone(phone)) return Response.json({ error: 'We need a real phone number to set up your payouts.' }, { status: 400 });
  if (!method) return Response.json({ error: 'Pick how you want to get paid.' }, { status: 400 });
  await (await refDb()).execute({
    sql: 'UPDATE taam_ref_accounts SET name = ?, phone = ?, payout_method = ?, updated_at = ? WHERE id = ?',
    args: [name, phone, method, new Date().toISOString(), account.id],
  });
  return Response.json({ ok: true });
}
