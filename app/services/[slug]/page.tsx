import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import siteContent from '../../content/siteContent.json';
import ContactCTA from '../../components/ContactCTA';
import TrialCTA from '../../components/TrialCTA';
import { TRIAL } from '../../lib/trial';
import { SERVICE_PAGES, getServicePage, PRICE_LINE, BONUS_LINE } from '../../lib/service-pages';
import PageHero from '@/components/sections/PageHero';
import CTASection from '@/components/sections/CTASection';
import Section from '@/components/editorial/Section';
import Headline from '@/components/editorial/Headline';
import Reveal from '@/components/editorial/Reveal';
import Arrow from '@/components/editorial/Arrow';
import JsonLd from '@/components/seo/JsonLd';
import { BUSINESS, BUSINESS_ID, breadcrumbSchema } from '@/lib/business';
import { SITE_URL } from '@/lib/site-url';

export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICE_PAGES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const service = getServicePage(slug);
  if (!service) return { title: 'Service not found' };

  return {
    title: service.metaTitle,
    description: service.metaDescription,
    openGraph: {
      title: `${service.metaTitle} | TAAM`,
      description: service.metaDescription,
      type: 'website',
      images: [{ url: '/og-home.png', width: 1200, height: 630, alt: `${service.name} by TAAM in Las Vegas` }],
    },
    alternates: { canonical: `${SITE_URL}/services/${service.slug}` },
  };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = getServicePage(slug);
  if (!service) notFound();

  const phone = siteContent.contact.phone;
  const others = SERVICE_PAGES.filter((s) => s.slug !== service.slug);
  const url = `${SITE_URL}/services/${service.slug}`;
  const firstMove = service.firstMove ?? 'film';
  const ctaLabel = `See what we'd ${firstMove} first`;
  // The trial is a week of video, so it leads on the video pages. Ads, websites and SEO lead with the talk form.
  const trialFirst = !service.price;

  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            '@id': `${url}#service`,
            name: `${service.name} in ${BUSINESS.city}`,
            serviceType: service.name,
            description: service.metaDescription,
            url,
            provider: { '@id': BUSINESS_ID },
            areaServed: { '@type': 'City', name: BUSINESS.city },
          },
          breadcrumbSchema([
            { name: 'Services', path: '/services' },
            { name: service.name, path: `/services/${service.slug}` },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: service.faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ]}
      />

      <PageHero
        eyebrow={service.name}
        title={service.h1}
        outlineFrom={service.outlineFrom}
        subtitle={service.intro}
        image={service.image}
        actions={
          trialFirst ? (
            <>
              <TrialCTA className="btn btn-solid">
                {TRIAL.cta} <Arrow />
              </TrialCTA>
              <ContactCTA className="btn">{ctaLabel}</ContactCTA>
            </>
          ) : (
            <ContactCTA className="btn btn-solid">
              {ctaLabel} <Arrow />
            </ContactCTA>
          )
        }
        note={
          <>
            {trialFirst ? (
              <>{TRIAL.line} After that it&apos;s month to month, no contract.</>
            ) : (
              <>
                Month to month, no contract. Not ready to talk yet?{' '}
                <TrialCTA className="link-line">{TRIAL.cta}</TrialCTA>: {TRIAL.line.charAt(0).toLowerCase() + TRIAL.line.slice(1)}
              </>
            )} Or call{' '}
            <a href={BUSINESS.phoneHref} className="link-line">
              {phone}
            </a>
            .
          </>
        }
      />

      <Section tone="ink" index="01" label="What you get">
        <Headline text={"What's\nincluded."} outlineFrom={1} className="display-lg mb-14 md:mb-20" />
        <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border-t-2 rule">
          {service.includes.map((item, i) => (
            <Reveal
              key={item.label}
              delay={i * 0.06}
              className="border-b-2 rule py-8 sm:pr-6 xl:border-b-0 xl:py-10 xl:[&:not(:first-child)]:border-l-2 xl:[&:not(:first-child)]:pl-6"
            >
              <dt className="eyebrow text-[color:var(--tone-muted)]">{item.label}</dt>
              <dd className="mt-4">
                <span className="display block text-[clamp(2rem,6vw,2.75rem)] xl:text-[clamp(1.7rem,2.2vw,2.4rem)] leading-none">{item.value}</span>
                <span className="mt-4 block text-base md:text-lg leading-snug font-medium text-[color:var(--tone-muted)]">
                  {item.detail}
                </span>
              </dd>
            </Reveal>
          ))}
        </dl>
        <Reveal className="mt-14 md:mt-20 max-w-3xl">
          <p className="eyebrow mb-4 text-[color:var(--tone-muted)]">What it costs</p>
          <p className="text-xl md:text-2xl font-extrabold leading-snug">{service.price ?? PRICE_LINE}</p>
          <p className="mt-4 text-base md:text-lg font-medium leading-snug text-[color:var(--tone-muted)]">{BONUS_LINE}</p>
        </Reveal>
      </Section>

      <Section tone="orange" index="02" label="How it works">
        <Headline text={'How it\nworks.'} outlineFrom={1} className="display-lg mb-14 md:mb-20" />
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-6 border-t-2 rule">
          {service.steps.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 0.05} className="border-b-2 rule py-8 md:py-10 md:pr-8">
              <span className="display outline-type text-[clamp(3rem,5vw,5rem)] leading-none">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="display display-sm mt-5">{step.title}</h3>
              <p className="lede mt-4">{step.description}</p>
            </Reveal>
          ))}
        </ol>
      </Section>

      <Section tone="ink" index="03" label="Proof">
        <div className="grid grid-cols-12 gap-x-6 gap-y-10">
          <Headline text={service.proof.headline} outlineFrom={1} className="display-lg col-span-12 md:col-span-7" />
          <Reveal className="col-span-12 md:col-span-5 lg:col-span-4 lg:col-start-9 self-end">
            <p className="lede text-[color:var(--tone-muted)]">{service.proof.body}</p>
            <Link href={service.proof.link.href} className="eyebrow link-line inline-block mt-8">
              {service.proof.link.label} <Arrow />
            </Link>
          </Reveal>
        </div>
        <dl className="mt-14 md:mt-20 grid grid-cols-1 sm:grid-cols-3 border-t-2 rule">
          {service.proof.stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.06} className="border-b-2 rule py-8 sm:border-b-0 sm:[&:not(:first-child)]:border-l-2 sm:[&:not(:first-child)]:pl-6">
              <dd className="display text-[clamp(2.6rem,6vw,4.5rem)] leading-none tabular-nums">{s.value}</dd>
              <dt className="eyebrow mt-3 text-[color:var(--tone-muted)]">{s.label}</dt>
            </Reveal>
          ))}
        </dl>

        <div className="mt-20 md:mt-28">
          <div className="mb-6 flex items-baseline justify-between gap-6">
            <p className="eyebrow text-[color:var(--tone-muted)]">Also from TAAM</p>
            <Link href="/services" className="eyebrow link-line">
              All services <Arrow />
            </Link>
          </div>
          <ul className="border-t-2 rule">
            {others.map((o) => (
              <li key={o.slug} className="border-b-2 rule">
                <Link href={`/services/${o.slug}`} className="group grid grid-cols-12 items-center gap-x-6 gap-y-2 py-6 md:py-8">
                  <span className="col-span-12 md:col-span-6 display display-sm hover-outline">
                    {o.name} in Las Vegas
                  </span>
                  <span className="col-span-11 md:col-span-5 text-base md:text-lg leading-snug font-medium text-[color:var(--tone-muted)]">
                    {o.summary}
                  </span>
                  <span className="col-span-1 justify-self-end">
                    <Arrow />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <CTASection
        title={`${service.name} in Las Vegas`}
        headline={'Give us\na call.'}
        buttonLabel={ctaLabel}
        primary={trialFirst ? 'trial' : 'talk'}
        phone={phone}
        email={siteContent.contact.email}
        description={`Tell us the goal you set. We'll show you what we'd ${firstMove} first. If we're not the right team, we'll refer you to someone who is.`}
        faqs={service.faqs}
      />
    </>
  );
}
