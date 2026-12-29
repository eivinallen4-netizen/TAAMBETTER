import { currentAccount } from '@/lib/referrals/auth';

/** The signed-in person's own details, so forms can fill themselves in. */
export async function GET() {
  const account = await currentAccount();
  return Response.json(account ? { name: account.name, email: account.email, phone: account.phone } : {}, { headers: { 'cache-control': 'private, no-store' } });
}
