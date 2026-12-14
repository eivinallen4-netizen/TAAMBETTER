import type { Metadata } from 'next';
import Link from 'next/link';
import ContactCTA from '../components/ContactCTA';
import TrialCTA from '../components/TrialCTA';
import { TRIAL } from '../lib/trial';
import { SERVICE_PAGES } from '../lib/service-pages';
import PageHero from '@/components/sections/PageHero';
import Section from '@/components/editorial/Section';
import Headline from '@/components/editorial/Headline';
import Reveal from '@/components/editorial/Reveal';
import Arrow from '@/components/editorial/Arrow';
import JsonLd from '@/components/seo/JsonLd';
import { BUSINESS, BUSINESS_ID, breadcrumbSchema } from '@/lib/business';
import { SITE_URL } from '@/lib/site-url';

export const metadata: Metadata = {
  title: 'Contact TAAM in Las Vegas, NV',
  description: `Call ${BUSINESS.phone} or send us the goal you set. ${BUSINESS.name} works with service businesses across Las Vegas, ${BUSINESS.hours.text}.`,
  openGraph: {
    title: 'Contact TAAM in Las Vegas, NV',
    description: `Call ${BUSINESS.phone} or send us the goal you set. A real person replies within 1 business day.`,
    type: 'website',
    images: [{ url: '/og-home.png', width: 1200, height: 630, alt: 'Contact TAAM in Las Vegas' }],
  },
  alternates: { canonical: `${SITE_URL}/contact` },
};

export default function Contact() {
  const details: { label: string; value: React.ReactNode; detail: React.ReactNode }[] = [
    {
      label: 'Call',
      value: (
        <a href={BUSINESS.phoneHref} className="link-line">
          {BUSINESS.phone}
        </a>
      ),
      detail: 'The fastest way to reach us.',
    },
    {
      label: 'Email',
      value: (
        <a href={`mailto:${BUSINESS.email}`} className="link-line break-all">
          {BUSINESS.email}
        </a>
      ),
      detail: 'A real person replies within 1 business day.',
    },
    {
      label: 'Hours',
      value: BUSINESS.hours.text,
      detail: `${BUSINESS.hours.closedText}.`,
    },
    {
      label: 'Where we work',
      value: BUSINESS.areaLabel,
      detail: (
        <>
          We film at your business, so there is no office to visit.{' '}
          <a href={BUSINESS.profiles.google} target="_blank" rel="noopener noreferrer" className="link-line text-white">
            Find {BUSINESS.name} on Google Maps <Arrow />
          </a>
        </>
      ),
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'ContactPage',
            url: `${SITE_URL}/contact`,
            name: 'Contact TAAM in Las Vegas',
            about: { '@id': BUSINESS_ID },
          },
          breadcrumbSchema([{ name: 'Contact', path: '/contact' }]),
        ]}
      />

      <PageHero
        eyebrow="Contact"
        title={'CONTACT\nTAAM IN\nLAS VEGAS'}
        outlineFrom={2}
        subtitle={`${BUSINESS.name} works with service businesses across Las Vegas. Call, email or tell us the goal you set.`}
        actions={
          <>
            <ContactCTA className="btn btn-solid">
              Tell us the goal you set <Arrow />
            </ContactCTA>
            <a href={BUSINESS.phoneHref} className="btn">
              Call {BUSINESS.phone}
            </a>
          </>
        }
        note={
          <>
            Two minutes. A real person replies within 1 business day. Not ready to talk yet?{' '}
            <TrialCTA className="link-line">{TRIAL.cta}</TrialCTA>.
          </>
        }
      />

      <Section tone="ink" index="01" label="The details">
        <Headline text={'How to\nreach us.'} outlineFrom={1} className="display-lg mb-14 md:mb-20" />
        <dl className="grid grid-cols-1 sm:grid-cols-2 border-t-2 rule">
          {details.map((d, i) => (
            <Reveal
              key={d.label}
              delay={i * 0.06}
              className="border-b-2 rule py-8 md:py-10 sm:pr-6 sm:[&:nth-child(even)]:border-l-2 sm:[&:nth-child(even)]:pl-6"
            >
              <dt className="eyebrow text-[color:var(--tone-muted)]">{d.label}</dt>
              <dd className="mt-4">
                <span className="block text-2xl md:text-3xl font-extrabold leading-tight">{d.value}</span>
                <span className="mt-3 block text-base md:text-lg leading-snug font-medium text-[color:var(--tone-muted)]">
                  {d.detail}
                </span>
              </dd>
            </Reveal>
          ))}
        </dl>
      </Section>

      <Section tone="orange" index="02" label="What we do">
        <Headline text={'What do\nyou need?'} outlineFrom={1} className="display-lg mb-14 md:mb-20" />
        <ul className="border-t-2 rule">
          {SERVICE_PAGES.map((service) => (
            <li key={service.slug} className="border-b-2 rule">
              <Link href={`/services/${service.slug}`} className="group grid grid-cols-12 items-center gap-x-6 gap-y-2 py-6 md:py-8">
                <span className="col-span-12 md:col-span-6 display display-sm hover-outline">{service.name} in Las Vegas</span>
                <span className="col-span-11 md:col-span-5 text-base md:text-lg leading-snug font-medium">{service.summary}</span>
                <span className="col-span-1 justify-self-end">
                  <Arrow />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
