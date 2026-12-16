import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import remarkNotes from 'remark-notes-plugin';

export default defineConfig({
  site: 'https://rishichawda.github.io',
  base: '/remark-notes-plugin',
  integrations: [starlight({ title: 'remark notes' })],
  markdown: {
    remarkPlugins: [[remarkNotes, { variant: 'tint' }]],
  },
});
