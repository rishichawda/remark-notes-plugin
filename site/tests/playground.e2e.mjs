// End-to-end tests for the home page and the playground. They drive a real browser against
// `astro preview`, so run a build first:  yarn astro build && node tests/playground.e2e.mjs
//
// The script starts the preview server on a free port and stops that process (by its PID)
// when the tests end. It passes --ignore-lock: without it Astro starts the server as a
// detached background process when it detects an AI agent, and the script could not stop it. Browser: Chromium by default (the installed Chrome when Playwright's own
// download is missing), or E2E_BROWSER=webkit.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';
import { sampleMarkdown } from '../src/lib/snippets.mjs';

const siteDir = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const looks = read('../src/data/looks.json');
const samples = read('../src/data/samples.json');
const { previewLimit, groupSize } = read('../src/data/playground.json');
const limitText = previewLimit.toLocaleString('en-US');
const config = (await import('../astro.config.mjs')).default;
const base = config.base;

const engine = process.env.E2E_BROWSER === 'webkit' ? 'webkit' : 'chromium';

let server;
let browser;
let origin;

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, child) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`astro preview exited early with code ${child.exitCode}`);
    try {
      const response = await fetch(url);
      if (response.status === 200) return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`astro preview did not answer 200 at ${url}`);
}

before(async () => {
  const port = await freePort();
  const astroBin = createRequire(import.meta.url).resolve('astro/package.json').replace(/package\.json$/, 'bin/astro.mjs');
  server = spawn(process.execPath, [astroBin, 'preview', '--ignore-lock', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: siteDir,
    stdio: 'ignore',
  });
  origin = `http://127.0.0.1:${port}`;
  await waitForServer(`${origin}${base}/`, server);

  if (engine === 'webkit') {
    browser = await webkit.launch();
  } else {
    // Playwright's own Chromium when it is downloaded, else the installed Chrome.
    try {
      browser = await chromium.launch();
    } catch {
      browser = await chromium.launch({ channel: 'chrome' });
    }
  }
});

after(async () => {
  // A page that froze must not hold the run: give the close a few seconds, then go on. The
  // browser is a child of this process, so Playwright ends it when the process exits.
  await Promise.race([browser?.close(), new Promise((resolve) => setTimeout(resolve, 5000).unref())]);
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        server.kill('SIGKILL');
        resolve();
      }, 3000);
      server.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
});

/** Opens the home page in a fresh context and waits until the playground script has wired itself. */
async function openHome({ reducedMotion, javaScriptEnabled = true, colorScheme, siteTheme } = {}) {
  const context = await browser.newContext({ reducedMotion, javaScriptEnabled, colorScheme });
  if (siteTheme) await context.addInitScript((value) => localStorage.setItem('starlight-theme', value), siteTheme);
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  await page.goto(`${origin}${base}/`);
  if (javaScriptEnabled) await page.waitForSelector('#pg-input[data-ready]');
  return { context, page, problems };
}

const outputHtml = (page) => page.$eval('#pg-output', (el) => el.innerHTML);
const outputIsEmpty = (page) => page.waitForFunction(() => document.querySelector('#pg-output').innerHTML.trim() === '');

test('playground: typing a tip updates the output with a remark-note-tip aside', async () => {
  const { context, page, problems } = await openHome();
  try {
    await page.fill('#pg-input', '> [!tip] Typed title\n> Typed body line');
    await page.waitForFunction(
      () => document.querySelector('#pg-output [data-remark-part="title"]')?.textContent === 'Typed title',
    );
    const aside = page.locator('#pg-output aside.remark-note-tip');
    assert.equal(await aside.count(), 1);
    assert.equal(await aside.getAttribute('data-remark-note'), 'tip');
    assert.equal(await aside.getAttribute('role'), 'note');
    assert.equal((await aside.locator('[data-remark-part="content"]').textContent()).trim(), 'Typed body line');
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('playground: changing the look sets data-variant on the aside', async () => {
  const { context, page } = await openHome();
  try {
    const options = await page.$$eval('#pg-look option', (els) => els.map((el) => el.value));
    assert.deepEqual(options, looks.map((look) => look.id), 'the select lists the ten looks from looks.json');
    for (const { id } of looks) {
      await page.selectOption('#pg-look', id);
      await page.waitForFunction(
        (want) => document.querySelector('#pg-output aside')?.getAttribute('data-variant') === want,
        id,
      );
      assert.equal(await page.locator('#pg-output aside').count(), 1, `look ${id}: one aside`);
      assert.equal(await page.locator('#pg-output aside.remark-note-tip').count(), 1, `look ${id}: still a tip`);
    }
  } finally {
    await context.close();
  }
});

test('playground: pasting <script>window.__x=1</script> leaves window.__x undefined', async () => {
  const { context, page, problems } = await openHome();
  try {
    // A real note next to the hostile HTML proves the render ran, so an empty result cannot pass by accident.
    const hostile = [
      '> [!tip] Safe note',
      '> The note renders.',
      '',
      '<script>window.__x=1</script>',
      '',
      '<img src="x" onerror="window.__x=2">',
      '',
      '<a href="javascript:window.__x=3" onclick="window.__x=4">link</a>',
    ].join('\n');
    await page.fill('#pg-input', hostile);
    await page.waitForFunction(
      () => document.querySelector('#pg-output [data-remark-part="title"]')?.textContent === 'Safe note',
    );
    let html = (await outputHtml(page)).toLowerCase();
    assert.ok(html.includes('data-remark-note="tip"'), 'the safe note rendered');
    assert.ok(!html.includes('<script'), 'no script element in the output');
    assert.ok(!html.includes('onerror'), 'no onerror attribute in the output');
    assert.ok(!html.includes('onclick'), 'no onclick attribute in the output');
    assert.ok(!html.includes('javascript:'), 'no javascript: url in the output');

    // The exact paste from the task, on its own: the output goes from the sample to nothing.
    await page.fill('#pg-input', '<script>window.__x=1</script>');
    await outputIsEmpty(page);
    await page.waitForTimeout(400);
    html = (await outputHtml(page)).toLowerCase();
    assert.ok(!html.includes('<script'));
    assert.equal(await page.evaluate(() => window.__x), undefined);
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('playground: empty input clears the output without error', async () => {
  const { context, page, problems } = await openHome();
  try {
    assert.ok((await outputHtml(page)).includes('data-remark-note="tip"'), 'the sample is rendered before clearing');
    await page.fill('#pg-input', '');
    await outputIsEmpty(page);
    assert.equal((await outputHtml(page)).trim(), '');

    // Whitespace only counts as empty. The sample comes back, then a blank line clears it again.
    await page.fill('#pg-input', '> [!note] Back\n> again');
    await page.waitForSelector('#pg-output aside.remark-note-note');
    await page.fill('#pg-input', '  \n\n  ');
    await outputIsEmpty(page);
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('playground: no console errors on load', async () => {
  const { context, page, problems } = await openHome();
  try {
    await page.waitForLoadState('networkidle');
    assert.equal(await page.inputValue('#pg-input'), sampleMarkdown('tip', samples.tip), 'the textarea holds the tip sample');
    assert.ok((await outputHtml(page)).includes('class="remark-note remark-note-tip"'), 'the sample is rendered');
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('playground: input without a marker renders a plain blockquote or paragraph, and an unknown type stays a blockquote', async () => {
  const { context, page, problems } = await openHome();
  try {
    await page.fill('#pg-input', '> just a quote');
    await page.waitForSelector('#pg-output blockquote');
    assert.equal(await page.locator('#pg-output [data-remark-note]').count(), 0, 'no note for a plain quote');
    assert.equal((await page.locator('#pg-output blockquote').textContent()).trim(), 'just a quote');

    await page.fill('#pg-input', 'plain paragraph');
    await page.waitForFunction(() => document.querySelector('#pg-output blockquote') === null);
    assert.equal((await page.locator('#pg-output p').textContent()).trim(), 'plain paragraph');
    assert.equal(await page.locator('#pg-output [data-remark-note]').count(), 0);

    await page.fill('#pg-input', '> [!nope] Mystery\n> body');
    await page.waitForSelector('#pg-output blockquote');
    assert.equal(await page.locator('#pg-output [data-remark-note]').count(), 0, 'an unknown type is not a note');
    const text = await page.locator('#pg-output blockquote').textContent();
    assert.ok(text.includes('[!nope]'), `the unknown marker stays visible in the quote, got: ${text}`);
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

/**
 * Pastes `text` into the box and watches the main thread while the output catches up. A timer
 * in the page beats every 16 ms and only runs when the main thread is free, so the longest gap
 * between beats is the longest freeze. Resolves with the timings, or rejects when the page does
 * not finish within 20 s (a frozen page cannot answer, so the wait is outside the page).
 */
async function pasteAndWatch(page, text, selector, expected) {
  const watch = page.evaluate(
    async ({ text, selector, expected }) => {
      const input = document.querySelector('#pg-input');
      let last = performance.now();
      let maxGap = 0;
      const beat = () => {
        const now = performance.now();
        maxGap = Math.max(maxGap, now - last);
        last = now;
      };
      const timer = setInterval(beat, 16);
      input.value = text;
      const start = performance.now();
      last = start;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const handlerMs = performance.now() - start;
      const count = () => document.querySelectorAll(`#pg-output ${selector}`).length;
      while (count() < expected) await new Promise((resolve) => setTimeout(resolve, 20));
      beat();
      const totalMs = performance.now() - start;
      await new Promise((resolve) => setTimeout(resolve, 200));
      beat();
      clearInterval(timer);
      return { handlerMs, totalMs, maxGapMs: maxGap, count: count() };
    },
    { text, selector, expected },
  );
  watch.catch(() => {});
  let guard;
  const frozen = new Promise((_, reject) => {
    guard = setTimeout(() => reject(new Error('the page did not show the output within 20 s (frozen or not updated)')), 20_000);
  });
  try {
    return await Promise.race([watch, frozen]);
  } finally {
    clearTimeout(guard);
  }
}

// A paste: sets the whole value at once and fires one input event (page.fill types large text slowly).
const paste = (page, text) =>
  page.evaluate((value) => {
    const input = document.querySelector('#pg-input');
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, text);

const closeQuietly = (context) => Promise.race([context.close(), new Promise((resolve) => setTimeout(resolve, 3000).unref())]);

for (const [name, unit, selector] of [
  ['minimal notes', '> [!tip]\n\n', 'aside'],
  ['one-letter paragraphs', 'a\n\n', 'p'],
]) {
  test(`playground: ${previewLimit.toLocaleString('en-US')} characters of ${name} render without freezing the page`, async () => {
    const { context, page, problems } = await openHome();
    try {
      const count = previewLimit / unit.length;
      assert.equal(Number.isInteger(count), true);
      const timing = await pasteAndWatch(page, unit.repeat(count), selector, count);
      console.log(`# ${name} at the limit (${engine}): ${JSON.stringify(timing)}`);
      assert.equal(timing.count, count, 'every block is in the output');
      assert.ok(timing.handlerMs < 50, `the input handler returned in ${timing.handlerMs.toFixed(1)} ms`);
      assert.ok(timing.totalMs < 5000, `the output caught up within 5 s (took ${timing.totalMs.toFixed(0)} ms)`);
      assert.ok(timing.maxGapMs < 1000, `the main thread was never blocked for 1 s (longest ${timing.maxGapMs.toFixed(0)} ms)`);
      assert.deepEqual(problems, []);
    } finally {
      await closeQuietly(context);
    }
  });
}

test('playground: the output is grouped so no parent holds more than the group size', async () => {
  const { context, page } = await openHome();
  try {
    await pasteAndWatch(page, 'a\n\n'.repeat(500), 'p', 500);
    const widest = await page.$eval('#pg-output', (out) => Math.max(...[out, ...out.querySelectorAll('*')].map((el) => el.children.length)));
    assert.ok(widest <= groupSize, `the widest parent has ${widest} children, the limit is ${groupSize}`);
  } finally {
    await closeQuietly(context);
  }
});

test('playground: the cap notice is announced once, when the cap first applies', async () => {
  const { context, page } = await openHome();
  try {
    await page.evaluate(() => {
      window.__announced = [];
      new MutationObserver(() => {
        const text = document.querySelector('#pg-status').textContent.trim();
        if (text) window.__announced.push(text);
      }).observe(document.querySelector('#pg-status'), { childList: true, characterData: true, subtree: true });
    });
    const long = (n) => '> [!tip] T\n> body\n\n'.repeat(n);
    await paste(page, long(Math.ceil((previewLimit * 2) / 16)));
    await page.waitForFunction(() => document.querySelectorAll('#pg-output aside').length > 10);
    await page.waitForFunction(() => window.__announced.length > 0);
    await paste(page, long(Math.ceil((previewLimit * 3) / 16)));
    await page.waitForTimeout(600);
    const said = await page.evaluate(() => window.__announced);
    const capMessages = said.filter((m) => m.includes(`first ${limitText} characters`));
    assert.equal(capMessages.length, 1, `announced once, got: ${JSON.stringify(said)}`);

    // Under the cap and over it again: the notice is announced again.
    await page.fill('#pg-input', '> [!tip] Short\n> small');
    await page.waitForFunction(() => document.querySelectorAll('#pg-output aside').length === 1);
    await paste(page, long(Math.ceil((previewLimit * 2) / 16)));
    await page.waitForFunction(() => document.querySelectorAll('#pg-output aside').length > 10);
    await page.waitForFunction((n) => window.__announced.length > n, said.length);
    assert.equal((await page.evaluate(() => window.__announced)).filter((m) => m.includes('characters')).length, 2);
  } finally {
    await closeQuietly(context);
  }
});

test('playground: a 200 KB paste keeps the page responsive and the output catches up', async () => {
  const { context, page, problems } = await openHome();
  try {
    const chunk = '> [!note] Title\n> A line of body text with `code` and a [link](https://example.com).\n\n';
    const paste = chunk.repeat(Math.ceil(200_000 / chunk.length)).slice(0, 200_000);
    assert.ok(paste.length >= 200_000);

    const timing = await page.evaluate(async (text) => {
      const input = document.querySelector('#pg-input');
      const longest = { value: 0 };
      let observer;
      try {
        observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) longest.value = Math.max(longest.value, entry.duration);
        });
        observer.observe({ entryTypes: ['longtask'] });
      } catch {
        longest.value = -1; // long task entries are not available in this engine
      }
      input.value = text;
      const start = performance.now();
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const handlerMs = performance.now() - start;
      const asides = () => document.querySelector('#pg-output').querySelectorAll('aside').length;
      while (asides() < 100) {
        if (performance.now() - start > 20_000) break;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      const totalMs = performance.now() - start;
      await new Promise((resolve) => setTimeout(resolve, 100));
      observer?.takeRecords().forEach((entry) => (longest.value = Math.max(longest.value, entry.duration)));
      observer?.disconnect();
      return { handlerMs, totalMs, asides: asides(), longestTaskMs: longest.value };
    }, paste);
    console.log(`# 200 KB paste (${engine}): ${JSON.stringify(timing)}`);

    assert.ok(timing.handlerMs < 50, `the input handler returned in ${timing.handlerMs.toFixed(1)} ms`);
    assert.ok(timing.asides >= 100, `the output caught up (${timing.asides} notes rendered)`);
    assert.ok(timing.totalMs < 5000, `the output caught up within 5 s (took ${timing.totalMs.toFixed(0)} ms)`);
    if (timing.longestTaskMs >= 0) {
      assert.ok(timing.longestTaskMs < 1000, `the longest main-thread task was ${timing.longestTaskMs.toFixed(0)} ms`);
    }
    // The preview is capped (WebKit needed about a minute for the full 200 KB), and says so.
    const fullCount = Math.floor(200_000 / chunk.length);
    assert.ok(timing.asides < fullCount / 2, `the preview was capped: ${timing.asides} of about ${fullCount} notes`);
    assert.equal(await page.locator('#pg-limit').isVisible(), true, 'the cap notice is shown');
    assert.match(await page.locator('#pg-limit').innerText(), new RegExp(`first ${limitText} characters`));
    assert.equal((await page.inputValue('#pg-input')).length, 200_000, 'the box keeps everything that was pasted');

    // Back under the cap: the notice goes away and the output is the whole input.
    await page.fill('#pg-input', '> [!tip] Short\n> small');
    await page.waitForFunction(() => document.querySelectorAll('#pg-output aside').length === 1);
    assert.equal(await page.locator('#pg-limit').isVisible(), false, 'no cap notice for a short input');
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
});

test('playground: reduced motion leaves the home hero with no running animation', async () => {
  const calm = await openHome({ reducedMotion: 'reduce' });
  try {
    const count = await calm.page.$eval('.hero', (el) => el.getAnimations({ subtree: true }).length);
    assert.equal(count, 0, 'hero animations with reduce');
    assert.equal(await calm.page.evaluate(() => document.getAnimations().length), 0, 'page animations with reduce');
  } finally {
    await calm.context.close();
  }

  // Control: the same page with no preference does animate the squiggle, so a zero above means something.
  const lively = await openHome({ reducedMotion: 'no-preference' });
  try {
    const count = await lively.page.$eval('.hero', (el) => el.getAnimations({ subtree: true }).length);
    assert.ok(count >= 1, `the squiggle animates without the preference (found ${count})`);
  } finally {
    await lively.context.close();
  }
});

test('playground: the scheme toggle scopes only the output region', async () => {
  for (const siteTheme of ['light', 'dark']) {
    const other = siteTheme === 'light' ? 'dark' : 'light';
    const { context, page } = await openHome({ siteTheme });
    try {
      const snapshot = () =>
        page.evaluate(() => ({
          root: document.documentElement.dataset.theme,
          scoped: [...document.querySelectorAll('[data-theme]')]
            .filter((el) => el !== document.documentElement)
            .map((el) => `${el.tagName}#${el.id}.${el.className}=${el.dataset.theme}`),
          pageBg: getComputedStyle(document.body).backgroundColor,
          headerBg: getComputedStyle(document.querySelector('header')).backgroundColor,
        }));
      const before = await snapshot();
      assert.equal(before.root, siteTheme);

      await page.check(`input[name="pg-scheme"][value="${other}"]`);
      assert.deepEqual(before.scoped, [], 'by default the output follows the site and has no scope of its own');
      await page.waitForFunction((want) => document.querySelector('#pg-surface').dataset.theme === want, other);

      const after = await snapshot();
      assert.equal(after.root, siteTheme, 'the site theme did not change');
      assert.equal(after.pageBg, before.pageBg, 'the page background did not change');
      assert.equal(after.headerBg, before.headerBg, 'the header background did not change');
      assert.equal(after.scoped.length, 1, 'exactly one scope appeared: the output surface');
      assert.match(after.scoped[0], /^DIV#pg-surface\./, 'and it is the playground surface');

      const surface = await page.$eval('#pg-output', (el) => {
        const scope = el.closest('[data-theme]');
        return { theme: scope.dataset.theme, bg: getComputedStyle(scope).backgroundColor, scheme: getComputedStyle(el.querySelector('aside')).colorScheme };
      });
      assert.equal(surface.theme, other);
      assert.equal(surface.scheme, other, 'the note itself draws in the chosen scheme');
      assert.equal(surface.bg, other === 'dark' ? 'rgb(22, 23, 31)' : 'rgb(255, 255, 255)', 'the surface uses that scheme\'s page color');

      // Back to "Match site": the scope goes away and the surface follows the page again.
      await page.check('input[name="pg-scheme"][value="site"]');
      await page.waitForFunction(() => !document.querySelector('#pg-surface').hasAttribute('data-theme'));
      assert.deepEqual((await snapshot()).scoped, []);
      assert.equal((await snapshot()).root, siteTheme);
    } finally {
      await context.close();
    }
  }
});

test('playground: keyboard order runs label, textarea, look, scheme', async () => {
  const { context, page } = await openHome();
  try {
    assert.equal(await page.locator('label[for="pg-input"]').isVisible(), true, 'the textarea has a visible label');
    assert.equal(await page.locator('label[for="pg-look"]').isVisible(), true, 'the select has a visible label');
    assert.equal(await page.locator('#pg-input').isEditable(), true, 'the script made the textarea editable');
    assert.equal(await page.locator('#pg-look').isEnabled(), true, 'the script enabled the select');
    await page.focus('#pg-input');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'pg-look');
    // WebKit's Tab key skips radio buttons unless a Safari setting is on, so the rest is Chromium only.
    if (engine !== 'chromium') return;
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.name), 'pg-scheme');
    await page.keyboard.press('Tab');
    const inOutput = await page.evaluate(() => document.querySelector('#pg-output').contains(document.activeElement));
    assert.equal(inOutput, false, 'the output holds no tab stop of its own');
  } finally {
    await context.close();
  }
});

test('playground: with JavaScript off the sample note is already in the output', async () => {
  const { context, page } = await openHome({ javaScriptEnabled: false });
  try {
    const html = await outputHtml(page);
    assert.ok(html.includes('class="remark-note remark-note-tip"'), 'the pre-rendered tip is there');
    assert.ok(html.includes('Pro tip'));
    assert.equal(await page.locator('#pg-output').isVisible(), true);
    assert.match(await page.locator('.pg-nojs').innerText(), /JavaScript/);
    assert.equal(await page.locator('#pg-input').getAttribute('readonly'), '', 'the textarea is read-only without a script');
    assert.equal(await page.locator('#pg-look').isDisabled(), true, 'the look select is disabled without a script');
    assert.equal(await page.locator('label[for="pg-input"]').isVisible(), true, 'the label is still visible');
  } finally {
    await context.close();
  }
});

test('playground: its script loads on the home page and not on the gallery', async () => {
  const jsOn = async (path) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const sizes = new Map();
    page.on('response', async (response) => {
      if (!response.url().endsWith('.js')) return;
      try {
        sizes.set(response.url(), (await response.body()).length);
      } catch {
        // a redirect or a closed page has no body to measure
      }
    });
    await page.goto(`${origin}${base}${path}`);
    await page.waitForLoadState('networkidle');
    await context.close();
    return sizes;
  };
  const home = await jsOn('/');
  const gallery = await jsOn('/looks/');
  const [bigUrl, bigSize] = [...home.entries()].sort((a, b) => b[1] - a[1])[0];
  assert.ok(bigSize > 100_000, `the home page loads the renderer chunk (${bigSize} bytes)`);
  assert.ok(!gallery.has(bigUrl), 'the gallery does not load the renderer chunk');
  assert.ok([...gallery.values()].every((size) => size < 100_000), 'no large script on the gallery');
});
