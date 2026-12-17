// Writes screenshots of the gate pages for Chromium and WebKit, light and dark, at a desktop and
// a narrow mobile width, to the directory in argv[2]. Run `yarn build` first.
//   node scripts/shots.mjs /path/to/out
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { base, launch, openPage, startPreview } from './browser-run.mjs';

const out = process.argv[2];
if (!out) {
  console.error('usage: node scripts/shots.mjs <output directory>');
  process.exit(2);
}
mkdirSync(out, { recursive: true });
const pages = JSON.parse(readFileSync(new URL('../src/data/gate-pages.json', import.meta.url), 'utf8'));
const viewports = { desktop: { width: 1280, height: 900 }, mobile: { width: 390, height: 844 } };

const { origin, stop } = await startPreview();
let count = 0;
try {
  for (const engine of ['chromium', 'webkit']) {
    const browser = await launch(engine);
    for (const path of pages) {
      for (const scheme of ['light', 'dark']) {
        for (const [size, viewport] of Object.entries(viewports)) {
          const { page, context } = await openPage(browser, `${origin}${base}${path}`, { scheme, viewport });
          const name = `${engine}-${scheme}-${size}-${path.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'home'}.png`;
          await page.screenshot({ path: join(out, name), fullPage: true });
          count += 1;
          await context.close();
        }
      }
    }
    await browser.close();
  }
} finally {
  stop();
}
console.log(`shots: wrote ${count} screenshots to ${out}`);
