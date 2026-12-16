import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import remarkNotes from 'remark-notes-plugin';

export default defineConfig({
  site: 'https://rishichawda.github.io',
  base: '/remark-notes-plugin',
  integrations: [
    starlight({
      title: 'remark notes',
      // Self-hosted variable fonts (Fontsource, all SIL OFL 1.1), then the brand tokens,
      // then the site styles that use them.
      customCss: [
        '@fontsource-variable/bricolage-grotesque/wght.css',
        '@fontsource-variable/inter/wght.css',
        '@fontsource-variable/jetbrains-mono/wght.css',
        './src/styles/tokens.css',
        './src/styles/site.css',
      ],
    }),
  ],
  markdown: {
    remarkPlugins: [[remarkNotes, { variant: 'tint' }]],
  },
});
