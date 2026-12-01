import Section from '@/components/editorial/Section';
import { ArticleCard } from './ArticleCard';
import { LOCAL_POSTS, type BlogPost } from '../local-posts';
import { publishedPages } from '../data';

/**
 * "More from the blog" under a post: the newest few other posts. Every post then gets links from other
 * posts, not only from /blog, which is what gets Google to crawl and index them.
 */
export default async function MorePosts({ currentSlug, count = 3 }: { currentSlug: string; count?: number }) {
  const written: BlogPost[] = (await publishedPages()).map((p) => ({
    slug: p.slug,
    title: p.title,
    meta_description: p.meta_description,
    published_at: p.published_at ?? p.updated_at,
  }));
  const others = [...LOCAL_POSTS, ...written]
    .filter((post, i, all) => post.slug !== currentSlug && all.findIndex((p) => p.slug === post.slug) === i)
    .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
    .slice(0, count);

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
