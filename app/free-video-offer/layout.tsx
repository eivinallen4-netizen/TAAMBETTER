import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Free 7-Day Trial',
  description:
    'Start a free 7-day trial with TAAM: 7 days of video for your business, on us. Only for businesses that are already open and making sales.',
  alternates: { canonical: '/free-video-offer' },
};

export default function FreeVideoOfferLayout({ children }: { children: React.ReactNode }) {
  return children;
}
