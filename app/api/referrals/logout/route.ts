import { signOut } from '@/lib/referrals/auth';

export async function POST() {
  await signOut();
  return Response.json({ ok: true });
}
