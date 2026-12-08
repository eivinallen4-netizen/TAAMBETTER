import type { Metadata } from 'next';
import Link from 'next/link';
import siteContent from '../content/siteContent.json';
import ContactCTA from '../components/ContactCTA';
import { SERVICE_PAGES, PRICE_LINE } from '../lib/service-pages';
import PageHero from '@/components/sections/PageHero';
import CTASection from '@/components/sections/CTASection';
import Section from '@/components/editorial/Section';
import Headline from '@/components/editorial/Headline';
import Reveal from '@/components/editorial/Reveal';
import Arrow from '@/components/editorial/Arrow';
import JsonLd from '@/components/seo/JsonLd';
import { BUSINESS, breadcrumbSchema } from '@/lib/business';
import { SITE_URL } from '@/lib/site-url';

export const metadata: Metadata = {
  title: 'Marketing Services in Las Vegas, NV',
  description:
    'What TAAM does for Las Vegas service businesses: video production, short-form video and social media management, from one team. $3,000 a month, month to month, no contract.',
  openGraph: {
    title: 'Marketing Services in Las Vegas, NV | TAAM',
    description: 'Video production, short-form video and social media management from one Las Vegas team.',
    type: 'website',
    images: [{ url: '/og-home.png', width: 1200, height: 630, alt: 'TAAM marketing services in Las Vegas' }],
  },
  alternates: { canonical: `${SITE_URL}/services` },
};

export default function Services() {
  const phone = siteContent.contact.phone;

  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Services', path: '/services' }])} />

      <PageHero
        eyebrow="Services"
        title={'MARKETING\nSERVICES IN\nLAS VEGAS'}
        outlineFrom={2}
        subtitle="Three services, one team, one monthly plan. Pick the part you came for."
        actions={
          <ContactCTA className="btn btn-solid">
            See what we&apos;d film first <Arrow />
          </ContactCTA>
        }
        note={
          <>
            Month to month, no contract. Or call{' '}
            <a href={BUSINESS.phoneHref} className="link-line">
              {phone}
            </a>
            .
          </>
        }
      />

      <Section tone="ink" index="01" label="What we do">
        <ol className="border-t-2 rule">
          {SERVICE_PAGES.map((service, i) => (
            <Reveal as="li" key={service.slug} delay={i * 0.05} className="border-b-2 rule">
              <Link href={`/services/${service.slug}`} className="group grid grid-cols-12 items-center gap-x-6 gap-y-4 py-8 md:py-12">
                <span className="col-span-2 md:col-span-1 eyebrow">{String(i + 1).padStart(2, '0')}</span>
                <h2 className="col-span-10 md:col-span-6 display display-md hover-outline">{service.name}</h2>
                <p className="col-span-10 col-start-3 md:col-span-4 md:col-start-auto text-base md:text-lg leading-relaxed font-medium text-[color:var(--tone-muted)]">
                  {service.summary}
                </p>
                <span className="hidden md:block col-span-1 justify-self-end">
                  <Arrow />
                </span>
              </Link>
            </Reveal>
          ))}
        </ol>
      </Section>

      <Section tone="orange" index="02" label="The price">
        <div className="grid grid-cols-12 gap-x-6 gap-y-10">
          <Headline text={'One plan.\nOne price.'} outlineFrom={1} className="display-lg col-span-12 md:col-span-7" />
          <Reveal className="col-span-12 md:col-span-5 lg:col-span-4 lg:col-start-9 self-end">
            <p className="lede">{PRICE_LINE}</p>
            <Link href="/" className="eyebrow link-line inline-block mt-8">
              See the full offer <Arrow />
            </Link>
          </Reveal>
        </div>
      </Section>

      <CTASection
        tone="ink"
        title="Marketing services in Las Vegas"
        headline={'Give us\na call.'}
        buttonLabel="See what we'd film first"
        phone={phone}
        email={siteContent.contact.email}
        description="Tell us the goal you set. We'll show you what we'd film first. If we're not the right team, we'll refer you to someone who is."
      />
    </>
  );
}
