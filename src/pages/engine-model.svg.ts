import type { APIRoute } from 'astro';
import { ISO_CSS } from '../../vendor/anatomy/iso-kit.mjs';
import { getOutboardScene, height, layerName, width } from '../lib/outboard-scene.mjs';

export const GET: APIRoute = () => {
  const scene = getOutboardScene();
  const drawing = scene.layerSvg(layerName, { width, height })
    .replace(/^<svg[^>]*>|<\/svg>$/g, '')
    .replace(/<path\b(?=[^>]*\bd="")[^>]*(?:\/>|><\/path>)/g, '');
  const poster = `<svg xmlns="http://www.w3.org/2000/svg" class="iso iso-svg" viewBox="77 75 466 460"><style>${ISO_CSS}\n${scene.css}</style>${drawing}</svg>`;
  return new Response(poster, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
};
