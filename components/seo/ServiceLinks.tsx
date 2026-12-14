import Link from 'next/link';
import { SERVICE_PAGES } from '@/app/lib/service-pages';

/** Words in an article's topic that point at one service more than the others. */
const HINTS: Record<string, RegExp> = {
  'short-form-video': /short|reel|tiktok|viral|hook/i,
  'social-media-management': /social|instagram|facebook|linkedin|post|follower|community/i,
  'video-production': /video|film|shoot|youtube|camera|edit/i,
  'paid-ads': /\bads?\b|ppc|paid|campaign/i,
  'web-design': /website|web design|landing page|redesign/i,
  'local-seo': /seo|google business|rank|search/i,
};

/**
 * One line of links from an article to the pages that sell the work, the closest match first.
 * Articles answer questions; these links send a reader who is ready to hire to the right page.
 */
export default function ServiceLinks({ topic = '', className = '' }: { topic?: string; className?: string }) {
  const ranked = [...SERVICE_PAGES].sort((a, b) => Number(HINTS[b.slug]?.test(topic) ?? false) - Number(HINTS[a.slug]?.test(topic) ?? false)).slice(0, 3);

  return (
    <p className={`font-semibold text-[color:var(--tone-muted)] ${className}`}>
      Want it done for you?{' '}
      {ranked.map((service, i) => (
        <span key={service.slug}>
          <Link href={`/services/${service.slug}`} className="link-line text-white">
            {service.name} in Las Vegas
          </Link>
          {i < ranked.length - 2 ? ', ' : i === ranked.length - 2 ? ' or ' : '.'}
        </span>
      ))}
    </p>
  );
}
