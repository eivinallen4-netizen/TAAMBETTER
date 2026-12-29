import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// The booking pages, in the website's own look (the other /c pages are the CRM's screens).
// Private to one person: never indexed, and the address is not passed on.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default function BookingLayout({ children }: { children: ReactNode }) {
  return children;
}
