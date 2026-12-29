import type { Metadata } from 'next';
import Headline from '@/components/editorial/Headline';
import Mascot from '@/components/editorial/Mascot';
import Reveal from '@/components/editorial/Reveal';
import Section from '@/components/editorial/Section';
import Arrow from '@/components/editorial/Arrow';
import HalftoneField from '@/components/editorial/HalftoneField';
import PayoutCalculator from '@/components/referrals/PayoutCalculator';
import SendReferral from '@/components/referrals/SendReferral';
import JsonLd from '@/components/seo/JsonLd';
import { BUSINESS, breadcrumbSchema } from '@/lib/business';
import { googleConfigured } from '@/lib/referrals/auth';
import { REFERRAL } from '@/lib/referrals/program';
import { SITE_URL } from '@/lib/site-url';

const description =
  'Send TAAM a client and get paid: 20% of their first month, then 5% a month for up to 4 more months. Free to join. Paid by direct deposit or cash.';

export const metadata: Metadata = {
  title: 'Referral Program: Get Paid for Every Client',
  description,
  openGraph: { title: 'Send us a client. Get paid. | TAAM', description, type: 'website', images: [{ url: '/og-home.png', width: 1200, height: 630, alt: 'TAAM referral program' }] },
  alternates: { canonical: `${SITE_URL}${REFERRAL.paths.page}` },
};

const STEPS = [
  { title: 'Say who it is', detail: 'A name or a business. Sign in once so we know who to pay.' },
  { title: 'Send the link', detail: 'It opens our calendar. They pick a time. We do the selling.' },
  { title: 'Get paid', detail: 'About a week after they pay us. Direct deposit or cash.' },
];

const RULES: { q: string; a: string }[] = [
  { q: 'How much do I get?', a: '20% of the client’s first month, then 5% of each month they stay, for up to 4 more months. If they leave early, the monthly part stops there.' },
  { q: 'What is the percentage taken from?', a: 'The monthly retainer they pay us. Hosting, ad spend and software don’t count, because that money isn’t ours. On a one-time project it’s 20% of the project price.' },
  { q: 'When do I get paid?', a: 'About a week after the client’s payment comes in. We send it by direct deposit, or hand you cash.' },
  { q: 'How do you know it was me?', a: `Your link is tied to your account. If they look around our site first, we still remember you sent them for ${REFERRAL.cookieDays} days. If two people send the same business, the first one counts.` },
  { q: 'Who can I send?', a: 'Any business that’s open and making sales. You can’t refer yourself, or a business we’re already talking to.' },
  { q: 'Do I have to tell them I get paid?', a: 'Yes. Your link page says it too, so nobody is surprised. It never changes their price.' },
];

export default function ReferPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Referral program', path: REFERRAL.paths.page }])} />

      <section className="tone-orange relative isolate overflow-clip">
        <HalftoneField />
        <div className="gutter pt-32 pb-20 md:pt-40 md:pb-28">
          <p className="eyebrow mb-10 md:mb-14">Referral program</p>
          <div className="grid grid-cols-12 items-end gap-x-6 gap-y-12">
            <Headline as="h1" immediate text={'Send us\na client.\nGet paid.'} outlineFrom={2} className="col-span-12 text-[14vw] lg:col-span-8 lg:text-[9.4vw]" />
            <Mascot pose="money-gun" size={520} priority className="mascot-pop col-span-8 col-start-5 h-auto w-full lg:col-span-4 lg:col-start-9" />
          </div>
          <div id="send" className="mt-12 grid scroll-mt-28 grid-cols-12 gap-x-6 gap-y-10 md:mt-16">
            <div className="col-span-12 lg:col-span-6">
              <SendReferral google={googleConfigured()} site={SITE_URL} />
            </div>
            <p className="lede col-span-12 max-w-xl lg:col-span-5 lg:col-start-8">20% of their first month. Then 5% every month they stay, for up to 4 more.</p>
          </div>
        </div>
      </section>

      <Section tone="ink" index="01" label="What you make">
        <Headline text={'What one\nclient pays.'} outlineFrom={1} className="display-lg mb-14 md:mb-20" />
        <PayoutCalculator />
        <p className="mt-8 max-w-2xl font-medium text-[color:var(--tone-muted)]">
          If they stay all 5 months. Based on their monthly retainer, without hosting, ad spend or software.
        </p>
      </Section>

      <Section tone="orange" index="02" label="How it works">
        <Headline text={'You know them.\nWe close them.'} outlineFrom={1} className="display-lg mb-14 md:mb-20" />
        <ol className="border-t-2 rule">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 0.05} className="grid grid-cols-12 items-baseline gap-x-6 gap-y-3 border-b-2 rule py-8 md:py-10">
              <span className="col-span-2 text-lg font-extrabold tabular-nums md:col-span-1">{i + 1}</span>
              <h3 className="display display-sm col-span-10 md:col-span-5">{s.title}</h3>
              <p className="col-span-10 col-start-3 text-base font-medium leading-snug md:col-span-6 md:col-start-auto md:text-lg">{s.detail}</p>
            </Reveal>
          ))}
        </ol>
      </Section>

      <Section tone="ink" index="03" label="The rules">
        <div className="grid grid-cols-12 gap-x-6 gap-y-12">
          <Headline text={'The\nrules.'} outlineFrom={1} className="display-lg col-span-12 lg:col-span-5" />
          <div className="col-span-12 border-t-2 rule lg:col-span-7">
            {RULES.map((r) => (
              <details key={r.q} className="group border-b-2 rule">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg font-bold outline-none focus-visible:underline md:text-xl [&::-webkit-details-marker]:hidden">
                  {r.q}
                  <span aria-hidden="true" className="text-3xl font-medium leading-none transition-transform duration-300 group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-2xl pb-7 text-base font-medium leading-relaxed text-[color:var(--tone-muted)] md:text-lg">{r.a}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>

      <Section tone="orange" index="04" label="Join">
        <div className="grid grid-cols-12 items-center gap-x-6 gap-y-12">
          <div className="col-span-12 lg:col-span-7">
            <Headline text={'Who do\nyou know?'} outlineFrom={1} className="display-lg" />
            <p className="lede mt-8 max-w-md">
              Free to join. Rather just tell us?{' '}
              <a href={BUSINESS.phoneHref} className="whitespace-nowrap underline underline-offset-4">Call {BUSINESS.phone}</a>.
            </p>
          </div>
          <div className="col-span-12 lg:col-span-5">
            <a href="#send" className="btn btn-solid">Send someone <Arrow dir="right" /></a>
          </div>
        </div>
      </Section>
    </>
  );
}
