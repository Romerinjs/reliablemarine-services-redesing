import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { copyFile, readFile } from 'node:fs/promises';

let outputDirectory;
const sitemapMetadata = {
  name: 'sitemap-page-metadata',
  hooks: { 'astro:build:done': ({ dir }) => { outputDirectory = dir; } },
};

async function serializePage(item) {
  const path = new URL(item.url).pathname;
  const html = await readFile(new URL(`.${path}index.html`, outputDirectory), 'utf8');
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  if (canonical !== item.url) return undefined;
  const lastmod = html.match(/property="article:modified_time" content="([^"]+)"/)?.[1]
    ?? html.match(/property="article:published_time" content="([^"]+)"/)?.[1];
  const links = [...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
    .map(([, lang, url]) => ({ lang, url }));
  return { ...item, ...(lastmod && { lastmod }), ...(links.length && { links }) };
}

export default defineConfig({
  site: 'https://reliablemarineservice.com',
  trailingSlash: 'always',
  integrations: [
    mdx(), sitemapMetadata, sitemap({ serialize: serializePage }),
    {
      name: 'legacy-sitemap-index',
      hooks: {
        'astro:build:done': ({ dir }) =>
          copyFile(new URL('sitemap-index.xml', dir), new URL('sitemap_index.xml', dir)),
      },
    },
  ],
  redirects: {
    '/df90atl': '/df90a/',
    '/category/blog': '/blog/',
    '/category/marine-chronicles': '/blog/',
    '/feed': '/rss.xml',
  },
});
