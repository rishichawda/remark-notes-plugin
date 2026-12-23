import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import remarkNotes from 'remark-notes-plugin';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSidebar, siteExists } from './src/lib/sidebar.mjs';

// The site map lives in src/data/nav.json; the sidebar keeps only the pages that exist.
// It is computed when the config loads, so `astro dev` shows a new page only after a restart.
const nav = JSON.parse(readFileSync(new URL('./src/data/nav.json', import.meta.url), 'utf8'));
const sidebar = buildSidebar(nav, siteExists(fileURLToPath(new URL('.', import.meta.url))));

// Social card and touch icon: file names and the card's alt text live in src/data/brand.json.
const brand = JSON.parse(readFileSync(new URL('./src/data/brand.json', import.meta.url), 'utf8'));

// Astro does not add the base path to a redirect target, so it is written into the target.
const base = '/remark-notes-plugin';
const site = 'https://rishichawda.github.io';
const cardUrl = `${site}${base}/${brand.card.file}`;

export default defineConfig({
  site,
  base,
  // The looks overview was the tint page under another URL, so the old address goes there.
  redirects: { '/looks': `${base}/looks/tint/` },
  // The plugin is the parent folder's package (a workspace link), so in dev its stylesheets sit
  // outside the site folder. Without this Vite refuses to serve them and the notes show unstyled.
  vite: { server: { fs: { allow: ['..'] } } },
  integrations: [
    starlight({
      title: 'remark notes',
      sidebar,
      // Open Graph and Twitter image tags need absolute URLs. Starlight already writes
      // twitter:card (summary_large_image), so only the image tags are added here.
      head: [
        { tag: 'meta', attrs: { property: 'og:image', content: cardUrl } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: String(brand.card.width) } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: String(brand.card.height) } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: brand.card.alt } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: cardUrl } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: `${base}/${brand.touchIcon}` } },
      ],
      // Starlight's SiteTitle slot: the six-bar mark and the display name. PageTitle stays
      // Starlight's own except on a splash page that writes its own h1 (the home page). Search wraps
      // Starlight's button to fix its accessible name; Footer wraps Starlight's to make scrollable
      // code blocks keyboard-focusable.
      components: {
        Header: './src/components/Header.astro',
        SiteTitle: './src/components/SiteTitle.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
        PageFrame: './src/components/PageFrame.astro',
        TwoColumnContent: './src/components/TwoColumnContent.astro',
        ContentPanel: './src/components/ContentPanel.astro',
        MarkdownContent: './src/components/MarkdownContent.astro',
        Sidebar: './src/components/Sidebar.astro',
        PageSidebar: './src/components/PageSidebar.astro',
        PageTitle: './src/components/PageTitle.astro',
        Search: './src/components/Search.astro',
        Footer: './src/components/Footer.astro',
      },
      // Self-hosted variable fonts (Fontsource, all SIL OFL 1.1), then the brand tokens,
      // then the site styles that use them.
      customCss: [
        '@fontsource-variable/bricolage-grotesque/wdth.css',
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
