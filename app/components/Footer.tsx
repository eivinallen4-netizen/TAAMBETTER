'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import siteContent from '../content/siteContent.json';
import { LEGAL } from '../lib/legal';
import { SERVICE_PAGES } from '../lib/service-pages';
import { BUSINESS } from '@/lib/business';
import ContactCTA from './ContactCTA';
import TrialCTA from './TrialCTA';
import { TRIAL } from '../lib/trial';
import Logo from '@/components/editorial/Logo';
import Arrow from '@/components/editorial/Arrow';

const socials = [
  { label: 'Instagram', key: 'instagram' },
  { label: 'LinkedIn', key: 'linkedin' },
  { label: 'X / Twitter', key: 'twitter' },
] as const;

export default function Footer() {
  const pathname = usePathname();
  const content = siteContent;

  if (pathname.startsWith('/admin') || pathname.startsWith('/onboarding/') || pathname.startsWith('/call/') || pathname.startsWith('/c/')) {
    return null;
  }

  return (
    <footer className="tone-ink relative overflow-clip">
      <div className="gutter pt-24 md:pt-32">
        <div className="grid grid-cols-12 gap-y-14 gap-x-6">
          <div className="col-span-12 lg:col-span-6">
            <p className="eyebrow mb-6 text-[color:var(--tone-muted)]">Start here</p>
            <TrialCTA className="display display-md text-left link-line">{TRIAL.cta}.</TrialCTA>
            <p className="mt-6 max-w-sm font-semibold text-[color:var(--tone-muted)]">
              {TRIAL.line} Rather talk first?{' '}
              <ContactCTA className="link-line text-white">Tell us the goal you set</ContactCTA>.
            </p>
          </div>

          <div className="col-span-6 md:col-span-4 lg:col-span-2 lg:col-start-7">
            <p className="eyebrow mb-5 text-[color:var(--tone-muted)]">Site</p>
            <ul className="space-y-2 font-semibold">
              <li><Link href="/" className="link-line">Home</Link></li>
              <li><Link href="/services" className="link-line">Services</Link></li>
              {SERVICE_PAGES.map((s) => (
                <li key={s.slug}><Link href={`/services/${s.slug}`} className="link-line">{s.name}</Link></li>
              ))}
              <li><Link href="/work" className="link-line">Work</Link></li>
              <li><Link href="/about" className="link-line">About</Link></li>
              <li><Link href="/tools" className="link-line">Free tools</Link></li>
              <li><TrialCTA className="link-line">{TRIAL.name}</TrialCTA></li>
              <li><Link href="/blog" className="link-line">Blog</Link></li>
              <li><Link href="/refer" className="link-line">Referral program</Link></li>
              <li><Link href="/careers" className="link-line">Careers</Link></li>
              <li><Link href="/contact" className="link-line">Contact</Link></li>
              <li><Link href="/blog/dont-let-your-agency-hold-you-back" className="link-line">Is your agency holding you back?</Link></li>
            </ul>
          </div>

          <div className="col-span-6 md:col-span-4 lg:col-span-2">
            <p className="eyebrow mb-5 text-[color:var(--tone-muted)]">Follow</p>
            <ul className="space-y-2 font-semibold">
              {socials.map((s) => (
                <li key={s.key}>
                  <a href={content.contact.social[s.key]} target="_blank" rel="noopener noreferrer" className="link-line">
                    {s.label} <Arrow />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-12 md:col-span-4 lg:col-span-2">
            <p className="eyebrow mb-5 text-[color:var(--tone-muted)]">Contact</p>
            <ul className="space-y-2 font-semibold">
              <li>{BUSINESS.name}</li>
              <li><a href={BUSINESS.phoneHref} className="link-line">{BUSINESS.phone}</a></li>
              <li><a href={`mailto:${BUSINESS.email}`} className="link-line break-all">{BUSINESS.email}</a></li>
              <li>{content.contact.address}</li>
            </ul>
          </div>
        </div>

        <div className="mt-24 flex flex-col sm:flex-row justify-between gap-2 border-t rule pt-6 text-sm text-[color:var(--tone-muted)]">
          <span>
            © {new Date().getFullYear()} {LEGAL.brand} ({LEGAL.entity}). All rights reserved. ·{' '}
            <Link href="/privacy" className="link-line">Privacy policy</Link> ·{' '}
            <Link href="/terms" className="link-line">Terms</Link>
          </span>
          <span className="uppercase tracking-[0.2em] text-xs font-bold">Better marketing for the best businesses</span>
        </div>
      </div>

      {/* Edge-cropped wordmark: the footer ends on the logo, cut by the bottom of the page */}
      <div aria-hidden="true" className="gutter mt-10 -mb-[4.5vw] text-taam-orange">
        <Logo variant="wordmark" className="w-full" title="" />
      </div>
    </footer>
  );
}
