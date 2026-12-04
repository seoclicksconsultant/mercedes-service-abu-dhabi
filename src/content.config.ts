import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const services = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number(),
    short: z.string(),
    blurb: z.string(),
    photo: z.string(),
    photoAlt: z.string(),
    photo2: z.string(),
    part: z.string(),
    scene: z.string(), // 3D model from src/scripts/models.ts
  }),
});

export const collections = { services };
