import type { MetadataRoute } from 'next';
import siteContent from './content/siteContent.json';
import { FREE_TOOLS } from './lib/tools';
import { CAREER_ROLES } from './lib/careers';
import { SITE_URL } from '@/lib/site-url';
import { publishedPages } from './blog/data';
import { LOCAL_POSTS } from './blog/local-posts';
import { SERVICE_PAGES } from './lib/service-pages';

const baseUrl = SITE_URL;

// Blog posts published from /admin/pages (or over MCP) come from the database. Built on every request: the
// cached (ISR) version stopped refreshing and left 22 live posts out of the sitemap, so Google never queued them.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await publishedPages();

  const publishedProjects = siteContent.projects.filter((p) => p.published !== false);

  const projectUrls = publishedProjects.map((project) => ({
    url: `${baseUrl}/work/${project.id}`,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  return [
    {
      url: baseUrl,
      changeFrequency: 'weekly' as const,
      priority: 1,
    },
    {
      url: `${baseUrl}/services`,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    },
    ...SERVICE_PAGES.map((service) => ({
      url: `${baseUrl}/services/${service.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    })),
    {
      url: `${baseUrl}/contact`,
      changeFrequency: 'yearly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/about`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/work`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools`,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/score`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/free-video-offer`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/refer`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/blog`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/careers`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date('2026-11-11').toISOString(),
      changeFrequency: 'yearly' as const,
      priority: 0.2,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date('2026-11-11').toISOString(),
      changeFrequency: 'yearly' as const,
      priority: 0.2,
    },
    ...CAREER_ROLES.map((role) => ({
      url: `${baseUrl}/careers/${role.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    ...FREE_TOOLS.map((tool) => ({
      url: `${baseUrl}/tools/${tool.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    ...projectUrls,
    // Hand-built posts (app/blog/local-posts.ts), skipping any slug the database also has.
    ...LOCAL_POSTS.filter((post) => !posts.some((page) => page.slug === post.slug)).map((post) => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: new Date(post.published_at).toISOString(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...posts.map((page) => ({
      url: `${baseUrl}/blog/${page.slug}`,
      lastModified: new Date(page.updated_at).toISOString(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
