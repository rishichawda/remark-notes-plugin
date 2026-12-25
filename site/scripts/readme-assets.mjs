// Renders the README's two example images, each light and dark, from the real plugin: the seven
// notes in src/data/samples.json (public/readme-notes-*.png) and the ten looks in
// src/data/looks.json (public/readme-looks-*.png). The notes go through remark-notes-plugin and
// the built stylesheets (../dist, so run `yarn build` at the repository root first), and
// Chromium screenshots them. Run `yarn readme-assets` after changing a look or the samples, and
// commit the PNGs.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import remarkNotes from 'remark-notes-plugin';
import { launch } from './browser-run.mjs';

const siteDir = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);
const fontFile = (pkg, file) => pathToFileURL(join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file)).href;

const samples = JSON.parse(readFileSync(join(siteDir, 'src/data/samples.json'), 'utf8'));
const looks = JSON.parse(readFileSync(join(siteDir, 'src/data/looks.json'), 'utf8'));
const dist = join(siteDir, '../dist');
const stylesheet = ['styles.css', ...looks.filter((l) => l.id !== 'tint').map((l) => `looks/${l.id}.css`)]
  .map((f) => readFileSync(join(dist, f), 'utf8'))
  .join('\n');

const noteMarkdown = (type) => `> [!${type}] ${samples[type].title}\n> ${samples[type].body}`;
async function render(markdown, options = {}) {
  const file = await unified()
    .use(remarkParse)
    .use(remarkNotes, { ...options, injectStyles: false })
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(markdown);
  return String(file);
}

const notes = await render(Object.keys(samples).map(noteMarkdown).join('\n\n'));

// Ten tiles, one per look, cycling through the seven types. Each look is labeled with its name.
const types = Object.keys(samples);
const tiles = await Promise.all(
  looks.map(async (look, i) => {
    const note = await render(noteMarkdown(types[i % types.length]), { variant: look.id });
    return `<figure class="tile"><figcaption>${look.id}</figcaption><div class="stage${look.id === 'glass' ? ' vivid' : ''}">${note}</div></figure>`;
  }),
);

// Page colors match GitHub's light and dark README backgrounds.
const themes = [
  { name: 'light', page: '#ffffff', text: '#1f2328', muted: '#59636e' },
  { name: 'dark', page: '#0d1117', text: '#e6edf3', muted: '#9198a1' },
];

const html = (theme, body) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: 'Inter'; font-weight: 100 900; src: url('${fontFile('@fontsource-variable/inter', 'inter-latin-wght-normal.woff2')}'); }
@font-face { font-family: 'Mono'; font-weight: 100 800; src: url('${fontFile('@fontsource-variable/jetbrains-mono', 'jetbrains-mono-latin-wght-normal.woff2')}'); }
${stylesheet}
:root { color-scheme: ${theme.name}; }
body { margin: 0; background: ${theme.page}; color: ${theme.text}; font: 16px/1.5 'Inter', system-ui, sans-serif; }
#shot { box-sizing: border-box; width: 720px; padding: 28px; }
#notes { display: grid; gap: 14px; }
#notes > aside { margin: 0; }
#looks { display: grid; grid-template-columns: 1fr 1fr; gap: 22px 18px; }
.tile { margin: 0; }
.tile figcaption { font: 600 12px/1 'Mono', monospace; color: ${theme.muted}; margin: 0 0 8px 2px; }
.stage { --rn-surface: ${theme.page}; box-sizing: border-box; min-height: 118px; padding: 14px; border-radius: 12px; background: ${theme.page}; }
.stage.vivid { background: linear-gradient(135deg, #ffd8a8, #f6a5c0 45%, #9db4ff); }
.stage > aside { margin: 0; }
#shot p { margin: 0; }
#shot code { font-family: 'Mono', monospace; font-size: 0.9em; }
</style><body data-theme="${theme.name}"><div id="shot">${body}</div></body>`;

const images = [
  { name: 'notes', body: `<div id="notes">${notes}</div>` },
  { name: 'looks', body: `<div id="looks">${tiles.join('')}</div>` },
];

const browser = await launch('chromium');
try {
  for (const { name, body } of images) {
    for (const theme of themes) {
      const page = await browser.newPage({ viewport: { width: 720, height: 900 }, deviceScaleFactor: 2 });
      const path = join(siteDir, 'node_modules/.cache/readme-assets', `${name}-${theme.name}.html`);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, html(theme, body));
      await page.goto(pathToFileURL(path).href);
      await page.evaluate(() => document.fonts.ready);
      const out = `public/readme-${name}-${theme.name}.png`;
      await page.locator('#shot').screenshot({ path: join(siteDir, out) });
      await page.close();
      console.log(`wrote ${out}`);
    }
  }
} finally {
  await browser.close();
}
