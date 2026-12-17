// Shared by a11y.mjs and shots.mjs: serve dist/ with `astro preview` on a free port and open a
// browser. `--ignore-lock` keeps the server a child of this process (without it Astro detaches
// when it detects an AI agent), so close() can stop it by PID.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';

const siteDir = fileURLToPath(new URL('..', import.meta.url));
const config = (await import('../astro.config.mjs')).default;
export const base = config.base;

const freePort = () =>
  new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

async function waitFor(url, child) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`astro preview exited early with code ${child.exitCode}`);
    try {
      if ((await fetch(url)).status === 200) return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`astro preview did not answer 200 at ${url}`);
}

/** Starts the preview server. Returns the origin and a stop() that ends it. */
export async function startPreview() {
  const port = await freePort();
  const astroBin = createRequire(import.meta.url).resolve('astro/package.json').replace(/package\.json$/, 'bin/astro.mjs');
  const server = spawn(process.execPath, [astroBin, 'preview', '--ignore-lock', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: siteDir,
    stdio: 'ignore',
  });
  const origin = `http://127.0.0.1:${port}`;
  const stop = () => {
    if (server.exitCode === null) server.kill('SIGTERM');
  };
  try {
    await waitFor(`${origin}${base}/`, server);
  } catch (error) {
    stop();
    throw error;
  }
  return { origin, stop };
}

/** Playwright's own browser when downloaded; Chromium falls back to the installed Chrome. */
export async function launch(engine) {
  if (engine === 'webkit') return webkit.launch();
  try {
    return await chromium.launch();
  } catch {
    return chromium.launch({ channel: 'chrome' });
  }
}

/** Opens a page in a fresh context with the site theme chosen the way Starlight stores it. */
export async function openPage(browser, url, { scheme, viewport }) {
  const context = await browser.newContext({ colorScheme: scheme, viewport });
  await context.addInitScript((value) => localStorage.setItem('starlight-theme', value), scheme);
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load' });
  return { page, context };
}
