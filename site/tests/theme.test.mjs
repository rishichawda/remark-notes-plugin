// Theme hooks on the package stylesheet, computed in a real browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launch } from '../scripts/browser-run.mjs';

test('theme hooks: a dark hook inside a light one, and the reverse, follow the nearest', async () => {
  const browser = await launch('chromium');
  try {
    const page = await browser.newPage();
    await page.setContent(
      '<div data-theme="light"><div class="dark"><aside data-remark-note="note" id="inner-dark"></aside></div></div>' +
        '<div class="dark"><div data-theme="light"><aside data-remark-note="note" id="inner-light"></aside></div></div>',
    );
    await page.addStyleTag({ path: fileURLToPath(new URL('../../dist/styles.css', import.meta.url)) });
    const scheme = (id) => page.$eval(`#${id}`, (note) => getComputedStyle(note).colorScheme);
    assert.equal(await scheme('inner-dark'), 'dark');
    assert.equal(await scheme('inner-light'), 'light');
  } finally {
    await browser.close();
  }
});
