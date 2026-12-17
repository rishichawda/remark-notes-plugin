import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  // The repository's CHANGELOG.md, the single source for the Changelog page. A workflow adds
  // each release to that file when it is published.
  changelog: defineCollection({ loader: glob({ pattern: 'CHANGELOG.md', base: '..' }) }),
};
