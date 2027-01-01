import Section from '@/components/editorial/Section';
import { ArticleCard } from './ArticleCard';
import { LOCAL_POSTS, type BlogPost } from '../local-posts';
import { publishedPages } from '../data';

/**
 * "More from the blog" under a post: the next older posts, wrapping round to the newest. Every post links on
 * to different ones, so each post gets the same number of links from other posts. That is what gets Google to
 * crawl and index the older ones; always listing the newest few left the rest linked only from /blog.
 */
export default async function MorePosts({ currentSlug, count = 4 }: { currentSlug: string; count?: number }) {
  const written: BlogPost[] = (await publishedPages()).map((p) => ({
    slug: p.slug,
    title: p.title,
    meta_description: p.meta_description,
    published_at: p.published_at ?? p.updated_at,
  }));
  const posts = [...LOCAL_POSTS, ...written]
    .filter((post, i, all) => all.findIndex((p) => p.slug === post.slug) === i)
    .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime() || a.slug.localeCompare(b.slug));
  const at = posts.findIndex((post) => post.slug === currentSlug);
  const others = [...posts.slice(at + 1), ...posts.slice(0, Math.max(at, 0))].slice(0, count);

  if (others.length === 0) return null;

  return (
    <Section tone="ink" label="More from the blog">
      <ul className="border-t-2 rule">
        {others.map((article) => (
          <ArticleCard key={article.slug} article={article} />
        ))}
      </ul>
    </Section>
  );
}
