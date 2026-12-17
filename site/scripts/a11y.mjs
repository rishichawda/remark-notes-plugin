// Accessibility gate: runs axe-core in Chromium over the pages that matter, in light and dark,
// on the built site (run `yarn build` first). Exits 1 on any serious or critical violation;
// lesser ones are printed. WebKit too with A11Y_BROWSER=webkit.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { base, launch, openPage, startPreview } from './browser-run.mjs';

const pages = JSON.parse(readFileSync(new URL('../src/data/gate-pages.json', import.meta.url), 'utf8'));
const engine = process.env.A11Y_BROWSER === 'webkit' ? 'webkit' : 'chromium';
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const gating = new Set(['serious', 'critical']);

const { origin, stop } = await startPreview();
const browser = await launch(engine);
let failures = 0;
try {
  for (const path of pages) {
    for (const scheme of ['light', 'dark']) {
      const { page, context } = await openPage(browser, `${origin}${base}${path}`, {
        scheme,
        viewport: { width: 1280, height: 900 },
      });
      await page.addScriptTag({ path: axePath });
      const { violations } = await page.evaluate(() => globalThis.axe.run(document, { resultTypes: ['violations'] }));
      const blocking = violations.filter((v) => gating.has(v.impact));
      failures += blocking.length;
      console.log(`${engine} ${scheme.padEnd(5)} ${path}: ${violations.length} violations, ${blocking.length} serious or critical`);
      for (const v of violations) {
        console.log(`  ${v.impact} ${v.id}: ${v.help}`);
        for (const node of v.nodes.slice(0, 3)) console.log(`    ${node.target.join(' ')}  ${(node.failureSummary ?? '').split('\n')[1] ?? ''}`);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  stop();
}
if (failures > 0) {
  console.error(`a11y: ${failures} serious or critical violations`);
  process.exit(1);
}
console.log('a11y: ok');
