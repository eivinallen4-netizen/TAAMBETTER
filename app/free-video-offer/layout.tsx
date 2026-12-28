import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '7 Free Videos for Your Business',
  description:
    'Get 7 free videos from TAAM: shorts, reels or long-form, made for your business. Only for businesses that are already open and making sales.',
  alternates: { canonical: '/free-video-offer' },
};

export default function FreeVideoOfferLayout({ children }: { children: React.ReactNode }) {
  return children;
}
