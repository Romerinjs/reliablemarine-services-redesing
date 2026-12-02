import type { APIRoute } from 'astro';
import { getOutboardScene, height, layerName, points, travel, width } from '../lib/outboard-scene.mjs';

export const GET: APIRoute = () => {
  const scene = getOutboardScene();
  return new Response(JSON.stringify({
    data: scene.data, points, travel, width,
    markup: scene.layerSvg(layerName, { width, height }),
  }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
