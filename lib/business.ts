import siteContent from '@/app/content/siteContent.json';
import { LEGAL } from '@/app/lib/legal';
import { SITE_URL } from '@/lib/site-url';

/**
 * The business's public details, in one place. The footer, the contact page and the schema all read
 * from here, so they can never disagree with each other.
 *
 * These have to match the Google Business Profile word for word (name, phone, hours). If one changes,
 * change the profile and this file together.
 */
const phone = siteContent.contact.phone;
const phoneDigits = phone.replace(/\D/g, '');

export const BUSINESS = {
  /** The public name, as on the Google Business Profile, Instagram and LinkedIn. */
  name: 'TAAM Better Marketing',
  /** The short name used in the logo and the page titles. */
  shortName: 'TAAM',
  legalName: LEGAL.entity,
  description:
    'Video marketing for Las Vegas service businesses. One team plans, films, edits and posts 30 short videos and 3 long-form videos a month.',
  phone,
  phoneHref: `tel:+1${phoneDigits}`,
  phoneSchema: `+1-${phoneDigits.slice(0, 3)}-${phoneDigits.slice(3, 6)}-${phoneDigits.slice(6)}`,
  email: siteContent.contact.email,
  city: 'Las Vegas',
  region: 'NV',
  state: 'Nevada',
  country: 'US',
  /** We film at the client's business, so there is no walk-in address to show. */
  areaLabel: 'Las Vegas, NV',
  hours: {
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    opens: '06:30',
    closes: '22:00',
    /** The same hours, in words, for the contact page. */
    text: 'Monday to Saturday, 6:30 AM to 10 PM',
    closedText: 'Closed Sunday',
  },
  /** The price a visitor can read on the homepage. */
  priceRange: '$2,500-$3,000 per month',
  profiles: {
    google: 'https://www.google.com/maps?cid=10353529687548521768',
    instagram: siteContent.contact.social.instagram,
    linkedin: siteContent.contact.social.linkedin,
  },
} as const;

export const BUSINESS_ID = `${SITE_URL}/#business`;

/** The local business, described once for search engines. Sits in the layout, so it is on every page. */
export function businessSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': BUSINESS_ID,
    name: BUSINESS.name,
    alternateName: BUSINESS.shortName,
    legalName: BUSINESS.legalName,
    url: SITE_URL,
    logo: `${SITE_URL}/brand-assets/logos/TAAM_logo_orange_on_white.png`,
    image: `${SITE_URL}/og-home.png`,
    description: BUSINESS.description,
    telephone: BUSINESS.phoneSchema,
    email: BUSINESS.email,
    priceRange: BUSINESS.priceRange,
    address: {
      '@type': 'PostalAddress',
      addressLocality: BUSINESS.city,
      addressRegion: BUSINESS.region,
      addressCountry: BUSINESS.country,
    },
    areaServed: {
      '@type': 'City',
      name: BUSINESS.city,
      containedInPlace: { '@type': 'State', name: BUSINESS.state },
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: BUSINESS.hours.days,
        opens: BUSINESS.hours.opens,
        closes: BUSINESS.hours.closes,
      },
    ],
    hasMap: BUSINESS.profiles.google,
    sameAs: [BUSINESS.profiles.google, BUSINESS.profiles.instagram, BUSINESS.profiles.linkedin],
  };
}

/** Breadcrumb trail for an inner page: Home, then each step. Paths are site-relative ("/services"). */
export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '' }, ...trail].map((step, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: step.name,
      item: `${SITE_URL}${step.path}`,
    })),
  };
}
