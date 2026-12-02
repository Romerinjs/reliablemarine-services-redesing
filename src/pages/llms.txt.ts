import type { APIRoute } from 'astro';
import { business, locations } from '../lib/site';

export const GET: APIRoute = ({ site }) => {
  const link = (title: string, path: string) => `- [${title}](${new URL(path, site)})`;
  return new Response([
    '# Reliable Marine Service',
    '',
    '> Authorized Suzuki outboard dealer and Suzuki-only service shop in Miami, Florida.',
    '',
    `${business.street}, ${business.locality}. ${business.hours} Eastern. Phone: ${business.phone}. Email: ${business.email}.`,
    'New Suzuki outboards, certified repowers, repairs, diagnostics, scheduled maintenance and genuine Suzuki OEM parts. Repower installation takes place at the Miami shop. Mobile and dockside repair options depend on the location and work. Every repower and repair includes an on-water sea trial.',
    '',
    '## Services',
    link('Suzuki outboard catalog', '/suzuki-outboard/'),
    link('Repowers', '/repowers/'),
    link('Suzuki outboard repair', '/outboard-repair-miami/'),
    link('Maintenance', '/maintenance/'),
    link('Diagnostics', '/diagnosis/'),
    link('Genuine parts', '/parts/'),
    link('Servicio en español', '/mecanico-fuera-de-borda-miami/'),
    link('Contact and shop hours', '/contact-us/'),
    '',
    '## Service areas',
    ...locations.map(({ label, href }) => link(label, href)),
    '',
    '## Optional',
    link('Bilingual journal', '/blog/'),
    link('RSS', '/rss.xml'),
    link('XML sitemap', '/sitemap-index.xml'),
    '',
  ].join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
