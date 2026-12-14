import type { Metadata } from 'next';
import Link from 'next/link';
import siteContent from '../content/siteContent.json';
import ContactCTA from '../components/ContactCTA';
import TrialCTA from '../components/TrialCTA';
import { TRIAL } from '../lib/trial';
import { SERVICE_PAGES, PRICE_LINE, SCOPED_PRICE_LINE } from '../lib/service-pages';
import PageHero from '@/components/sections/PageHero';
import CTASection from '@/components/sections/CTASection';
import Section from '@/components/editorial/Section';
import Headline from '@/components/editorial/Headline';
import Mascot from '@/components/editorial/Mascot';
import Reveal from '@/components/editorial/Reveal';
import Arrow from '@/components/editorial/Arrow';
import JsonLd from '@/components/seo/JsonLd';
import { BUSINESS, breadcrumbSchema } from '@/lib/business';
import { SITE_URL } from '@/lib/site-url';

export const metadata: Metadata = {
  title: 'Marketing Services in Las Vegas, NV',
  description:
    'What TAAM does for Las Vegas service businesses: video, Google and Meta ads, websites, local SEO, SMS follow-up and tracking, from one team that finds where your leads get lost.',
  openGraph: {
    title: 'Marketing Services in Las Vegas, NV | TAAM',
    description: 'Video, Google and Meta ads, websites, local SEO and SMS follow-up from one Las Vegas team.',
    type: 'website',
    images: [{ url: '/og-home.png', width: 1200, height: 630, alt: 'TAAM marketing services in Las Vegas' }],
  },
  alternates: { canonical: `${SITE_URL}/services` },
};

/** The path a customer takes, and the question we ask at each stop. */
const LEAKS = [
  { stop: 'The ad', question: 'Are the right people clicking, or is the ad talking about the wrong problem?' },
  { stop: 'The website', question: 'They clicked. Did the page give them a reason to call, or did they leave?' },
  { stop: 'The follow-up', question: 'They filled out the form. Did anyone get back to them fast enough?' },
  { stop: 'The handoff', question: 'Did your team even get the message, and did they know to answer it right away?' },
];

/** What we do that a lot of marketing companies skip. Each line is something we really do. */
const DIFFERENT = [
  {
    title: 'We read the comments',
    detail: 'Before we write an ad, we go through Instagram and Facebook and read what people are really complaining about. The ads are built around that.',
  },
  {
    title: 'We test a whole batch',
    detail: 'We make a lot of ads and A/B test them against each other, on Google and on Meta.',
  },
  {
    title: 'We text every lead',
    detail: 'Every ad we run comes with SMS follow-up, so a lead hears back before they call someone else.',
  },
  {
    title: 'We set up the tracking',
    detail: 'Calls, forms and bookings, tracked correctly from the first day. A lot of companies skip it. We track all your data.',
  },
  {
    title: 'We match your Google profile',
    detail: 'SEO needs a Google Business Profile, and your website has to match it all the way down to the legal business name.',
  },
  {
    title: 'We film it ourselves',
    detail: 'We come to you, film on pro cameras and edit everything in house.',
  },
  {
    title: 'You click what to change',
    detail: 'On website builds we send a review link. You click through the site and note what you do not like. We update it, and every version is kept.',
  },
];

export default function Services() {
  const phone = siteContent.contact.phone;

  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Services', path: '/services' }])} />

      <PageHero
        eyebrow="Services"
        title={'MARKETING\nSERVICES IN\nLAS VEGAS'}
        outlineFrom={2}
        subtitle="Video, ads, websites and SEO from one team. Pick the part you came for, or let us find where your leads are getting lost."
        actions={
          <>
            <TrialCTA className="btn btn-solid">
              {TRIAL.cta} <Arrow />
            </TrialCTA>
            <ContactCTA className="btn">See what we&apos;d fix first</ContactCTA>
          </>
        }
        note={
          <>
            {TRIAL.line} After that it&apos;s month to month, no contract. Or call{' '}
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

      <Section tone="orange" index="02" label="Full strategy">
        <div className="grid grid-cols-12 gap-x-6 gap-y-10 mb-14 md:mb-20">
          <Headline text={'Where do\nleads get lost?'} outlineFrom={1} className="display-lg col-span-12 md:col-span-7" />
          <Reveal className="col-span-12 md:col-span-5 lg:col-span-4 lg:col-start-9 self-end">
            <p className="lede">
              A lot of marketing companies sell you one thing: a video package, Meta ads or a website. We look at the
              whole path first, find where customers drop off and fix that part.
            </p>
          </Reveal>
        </div>
        <ol className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border-t-2 rule">
          {LEAKS.map((leak, i) => (
            <Reveal
              as="li"
              key={leak.stop}
              delay={i * 0.06}
              className="border-b-2 rule py-8 sm:pr-6 xl:border-b-0 xl:py-10 xl:[&:not(:first-child)]:border-l-2 xl:[&:not(:first-child)]:pl-6"
            >
              <span className="display outline-type text-[clamp(3rem,5vw,5rem)] leading-none">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="display display-sm mt-5">{leak.stop}</h3>
              <p className="mt-4 text-base md:text-lg leading-snug font-medium">{leak.question}</p>
            </Reveal>
          ))}
        </ol>
      </Section>

      <Section tone="ink" index="03" label="Why we're different">
        <div className="relative grid grid-cols-12 gap-x-6 gap-y-10 mb-14 md:mb-20">
          <Headline text={'The parts\nothers skip.'} outlineFrom={1} className="display-lg col-span-12 md:col-span-8" />
          <Reveal className="hidden md:block col-span-3 col-start-10 self-end justify-self-end w-40 lg:w-52">
            <Mascot pose="phone" size={208} className="w-full h-auto" />
          </Reveal>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 border-t-2 rule">
          {DIFFERENT.map((item, i) => (
            <Reveal as="li" key={item.title} delay={i * 0.04} className="border-b-2 rule py-7 md:py-9 md:pr-8">
              <h3 className="display display-sm">{item.title}</h3>
              <p className="mt-3 text-base md:text-lg leading-snug font-medium text-[color:var(--tone-muted)]">{item.detail}</p>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section tone="orange" index="04" label="The price">
        <div className="grid grid-cols-12 gap-x-6 gap-y-10">
          <Headline text={'We add.\nWe never cut.'} outlineFrom={1} className="display-lg col-span-12 md:col-span-7" />
          <Reveal className="col-span-12 md:col-span-5 lg:col-span-4 lg:col-start-9 self-end">
            <p className="lede">{PRICE_LINE}</p>
            <p className="mt-5 text-base md:text-lg font-medium leading-snug">Ads, websites and SEO: {SCOPED_PRICE_LINE.charAt(0).toLowerCase() + SCOPED_PRICE_LINE.slice(1)}</p>
            <Link href="/" className="eyebrow link-line inline-block mt-8">
              See the full offer <Arrow />
            </Link>
          </Reveal>
        </div>
        <dl className="mt-14 md:mt-20 grid grid-cols-1 sm:grid-cols-2 border-t-2 rule">
          <Reveal className="border-b-2 rule py-8 md:py-10 sm:pr-6">
            <dt className="eyebrow">Take more than one</dt>
            <dd className="mt-4">
              <span className="display block text-[clamp(2rem,6vw,2.75rem)] leading-none">We add more</span>
              <span className="mt-4 block text-base md:text-lg leading-snug font-medium">
                Package video with ads, a website or SEO and we add more work to your plan. Same rates.
              </span>
            </dd>
          </Reveal>
          <Reveal delay={0.06} className="border-b-2 rule py-8 md:py-10 sm:border-l-2 sm:pl-6">
            <dt className="eyebrow">Pay 3 months up front</dt>
            <dd className="mt-4">
              <span className="display block text-[clamp(2rem,6vw,2.75rem)] leading-none">We add even more</span>
              <span className="mt-4 block text-base md:text-lg leading-snug font-medium">
                Plans are month to month. Pay for 3 months in advance and we put more into them. Ask us what we&apos;d add.
              </span>
            </dd>
          </Reveal>
        </dl>
      </Section>

      <CTASection
        tone="ink"
        title="Marketing services in Las Vegas"
        headline={'Give us\na call.'}
        buttonLabel="See what we'd fix first"
        phone={phone}
        email={siteContent.contact.email}
        description="Tell us the goal you set. We'll look at your ads, your website and your follow-up, and show you what we'd fix first. If we're not the right team, we'll refer you to someone who is."
      />
    </>
  );
}
