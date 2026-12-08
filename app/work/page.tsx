import type { Metadata } from 'next';
import siteContent from '../content/siteContent.json';
import PageHero from '@/components/sections/PageHero';
import CTASection from '@/components/sections/CTASection';
import Section from '@/components/editorial/Section';
import WorkGrid from './WorkGrid';
import JsonLd from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/business';
import { SITE_URL } from '@/lib/site-url';

export const metadata: Metadata = {
  title: 'Our Work: Video and Content Marketing',
  description: 'Case studies from TAAM: creative that made real customers say WOW, for businesses that were already great at what they do.',
  alternates: {
    canonical: `${SITE_URL}/work`,
  },
};

export default function Work() {
  const content = siteContent;
  const hero = content.hero.work;
  const publishedProjects = content.projects.filter((p) => p.published !== false);

  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Work', path: '/work' }])} />
      <PageHero eyebrow="Selected work" title={hero.title} outlineFrom={2} size="lg" subtitle={hero.subtitle} />

      <Section tone="ink" index="01" label="Case studies">
        <WorkGrid projects={publishedProjects} />
      </Section>

      <CTASection
        title="Your business could be next."
        headline={'Your\nturn.'}
        description="Tell us the goals you set. We'll see if we can give you better marketing, or refer you to someone who can."
      />
    </>
  );
}
