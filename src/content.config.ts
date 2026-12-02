import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const imageFields = {
  image: z.string().startsWith('/images/'),
  imageAlt: z.string().min(1),
  imagePosition: z.string().optional(),
};

const metadata = {
  title: z.string().min(1),
  description: z.string().min(1),
  language: z.enum(['en', 'es']).default('en'),
};

const pages = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/pages' }),
  schema: z.object({
    ...metadata, ...imageFields,
    headline: z.string().optional(),
    label: z.string(),
    kind: z.enum(['service', 'area', 'about', 'guide', 'legal']),
    contact: z.string().optional(),
    summary: z.string().optional(),
    related: z.array(z.string()).default([]),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/posts' }),
  schema: z.object({
    ...metadata, ...imageFields,
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    category: z.enum(['Maintenance', 'Repowering', 'Outboards', 'On the Water', 'News']),
    author: z.string().default('Reliable Marine Service'),
    tags: z.array(z.string()).default([]),
    translation: z.string().optional(),
    canonicalSlug: z.string().optional(),
    archived: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

const engines = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/engines' }),
  schema: z.object({
    ...metadata, ...imageFields,
    model: z.string(),
    hp: z.number().int().positive(),
    family: z.enum(['Mid-size', 'Inline 4', 'V6', 'Dual Prop', 'Stealth Line']),
    specs: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
  }),
});

export const collections = { pages, posts, engines };
