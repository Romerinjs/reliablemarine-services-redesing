import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { business } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getCollection('posts', ({ data }) => !data.draft && !data.archived && !data.canonicalSlug && data.published <= new Date());
  return rss({
    site: site!,
    title: 'Reliable Marine Journal',
    description: 'Suzuki outboard maintenance, repowers and South Florida boating guides. English and Español.',
    items: posts.sort((a, b) => b.data.published.valueOf() - a.data.published.valueOf()).map(({ id, data }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.published,
      author: `${business.email} (${data.author})`,
      categories: [data.category, data.language],
      link: `/${id}/`,
    })),
  });
};
