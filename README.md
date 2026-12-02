# Reliable Marine Service

Sitio estático en Astro y MDX. La web comercial está en inglés, con artículos bilingües y una página de servicio en español.

## Ejecutar

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview
```

Node.js 22.23.4 o posterior y npm 9.6.5 o posterior. El resultado estático se genera en `dist/`; el proyecto no depende de WordPress para servir páginas. Las consultas comerciales preparan un mensaje que el visitante envía desde WhatsApp o su cliente de correo.

Vercel usa el preset de Astro y publica `dist/`. La dirección `*.vercel.app` lleva `X-Robots-Tag: noindex` porque las URLs canónicas apuntan al dominio de Reliable Marine.

## Publicar y editar con Grok u otro agente

Cada artículo vive en `src/content/posts/<slug>.mdx`. El nombre del archivo es su URL pública. Un artículo nuevo puede empezar así:

```mdx
---
title: "Título único"
description: "Una frase que explique qué aprenderá el lector."
language: es
published: "2026-12-02"
category: Maintenance
author: "Reliable Marine Service"
tags: ["Suzuki", "Mantenimiento"]
image: "/images/posts/mi-articulo.webp"
imageAlt: "Descripción de la fotografía"
draft: true
---

Empieza con una respuesta breve a la pregunta principal.

## Después desarrolla el tema

Cita manuales o fuentes cuando incluyas intervalos, cifras o especificaciones.
```

Guarda la imagen en `public/images/posts/`. Los temas admitidos son `Maintenance`, `Repowering`, `Outboards`, `On the Water` y `News`. Si existe una traducción, añade `translation: "slug-del-otro-articulo"` en ambos archivos. Al editar contenido publicado, conserva el `slug` y la fecha original, y añade `updated` con la fecha real de revisión. `archived: true` conserva las URLs de ofertas antiguas y las identifica como archivo. Para publicar, quita `draft` o cámbialo a `false`, y verifica con `npm run check` y `npm run build`.

Las páginas comerciales están en `src/content/pages/`; las fichas de motores, en `src/content/engines/`. Los datos de contacto se editan en `src/lib/site.ts`. El build genera el sitemap, `robots.txt`, RSS y `llms.txt`. El origen canónico se configura en `astro.config.mjs`. Tres copias del archivo original conservan su URL mediante `canonicalSlug` y quedan fuera del sitemap y del feed.

## Visor 3D

`src/lib/outboard-scene.mjs` define el motor didáctico de 91 piezas. Anatomy proyecta sus sólidos y ordena las caras de cada pose; GSAP mueve los conjuntos, la rotación y el encuadre en `src/scripts/engine-lab.ts`. El visor dibuja las mismas rutas vectoriales con Canvas para evitar actualizar el DOM en cada fotograma del giro y conserva una alternativa SVG. Los módulos de Anatomy necesarios para compilar el sitio y ejecutar `npm run audit:engine` están en `vendor/anatomy/`.

El bloque de contacto animado se reutiliza en `src/components/ContactBand.astro`. Su video del océano proviene de [Pexels](https://www.pexels.com/video/dramatic-blue-ocean-waves-from-above-38707205/). La [toma de apertura del hero](https://www.pexels.com/video/aerial-view-of-speedboat-cruising-on-blue-ocean-waters-40304481/) también es de Pexels; edita las opciones `film` y `banners` en `src/pages/index.astro` para cambiar la apertura o los banners de Reliable Marine.

El catálogo, los artículos y la fotografía se migraron del sitio de Reliable Marine. Instagram `@reliable.marine` sirvió como referencia de identidad visual.
