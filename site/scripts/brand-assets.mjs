// Renders the PNG brand assets from markup in this file, in Chromium, with the site's own
// self-hosted fonts: public/apple-touch-icon.png (180 x 180, opaque white, as iOS needs),
// public/social-card.png (1200 x 630, the Open Graph and Twitter card) and the transparent
// logo lockups public/logo-light.png and public/logo-dark.png that the README shows (a README
// image cannot load web fonts, so the wordmark is rendered here). Run `yarn brand` after
// changing the mark or the card copy, and commit the PNGs. Colors are the note hues from
// src/styles/tokens.css, written as hex because an image cannot read CSS variables.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from './browser-run.mjs';

const siteDir = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);
const fontFile = (pkg, file) => pathToFileURL(join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file)).href;

const light = { ink: '#1d1b22', note: '#4c83c0', tip: '#499442', important: '#a25ec2', warning: '#cf7e00', caution: '#d1433f', quote: '#7c7f92', bonus: '#209385' };
const dark = { ink: '#f4f2f8', note: '#8dc2fe', tip: '#87d47f', important: '#dfa1fe', warning: '#ffb15e' };
const hue = light;
const bang = (x, c = hue) => `<rect x="${x}" y="8.5" width="4.6" height="13" rx="2.3" fill="${c.important}"/><circle cx="${x + 2.3}" cy="26.4" r="2.4" fill="${c.important}"/>`;
const line = (x, y, w, color) => `<rect x="${x}" y="${y}" width="${w}" height="4.2" rx="2.1" fill="${color}"/>`;
const strokeOf = (c) => `fill="none" stroke="${c.ink}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"`;
const stroke = strokeOf(hue);

const wide = (height, c = hue) =>
  `<svg width="${Math.round((height * 50) / 36)}" height="${height}" viewBox="0 0 50 36"><path d="M11 4H4.5V32H11M39 4H45.5V32H39" ${strokeOf(c)}/>${bang(10, c)}${line(19.5, 8.5, 19.5, c.note)}${line(19.5, 16.4, 19.5, c.tip)}${line(19.5, 24.3, 11.7, c.warning)}</svg>`;
const square = (size) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 36 36"><path d="M11 4H4.5V32H11M25 4H31.5V32H25" ${stroke}/>${bang(9.5)}<rect x="17.5" y="9.5" width="10.5" height="4" rx="2" fill="${hue.note}"/><rect x="17.5" y="17" width="7" height="4" rx="2" fill="${hue.warning}"/></svg>`;

const fonts = `
@font-face { font-family: 'Bricolage'; font-weight: 200 800; font-stretch: 75% 100%; src: url('${fontFile('@fontsource-variable/bricolage-grotesque', 'bricolage-grotesque-latin-wdth-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'Mono'; font-weight: 100 800; src: url('${fontFile('@fontsource-variable/jetbrains-mono', 'jetbrains-mono-latin-wght-normal.woff2')}') format('woff2'); }`;

const touchIcon = `<body style="margin:0;width:180px;height:180px;background:#fff;display:flex;align-items:center;justify-content:center">${square(132)}</body>`;

const card = `<body style="margin:0;width:1200px;height:630px;box-sizing:border-box;padding:70px 80px;background:#fff;color:${hue.ink};display:flex;flex-direction:column;justify-content:space-between;font-family:'Bricolage',system-ui,sans-serif">
  <div style="display:flex;align-items:center;gap:22px">${wide(72)}<span style="font-weight:700;font-size:54px;line-height:1;letter-spacing:-0.01em">remark notes</span></div>
  <div>
    <div style="font-size:26px;font-weight:600;color:#5d5a68;margin-bottom:18px">A remark plugin</div>
    <div style="font-weight:800;font-size:76px;line-height:1.05;letter-spacing:-0.02em">Seven kinds of note.<br>Ten looks.<br>One blockquote.</div>
  </div>
  <div style="display:flex;align-items:center;gap:30px">
    <div style="font-family:'Mono',monospace;font-size:28px;background:#f4f4f7;border-radius:12px;padding:14px 22px">$ npm install remark-notes-plugin</div>
    <div style="display:flex;gap:6px;flex:1">${['note', 'tip', 'important', 'warning', 'caution', 'quote', 'bonus'].map((t) => `<i style="flex:1;height:10px;background:${hue[t]}"></i>`).join('')}</div>
  </div>
</body>`;

const lockup = (c) =>
  `<body style="margin:0;background:transparent"><div id="lockup" style="display:inline-flex;align-items:center;gap:22px;padding:8px;color:${c.ink};font-family:'Bricolage',system-ui,sans-serif">${wide(88, c)}<span style="font-weight:700;font-size:66px;line-height:1;letter-spacing:-0.01em">remark notes</span></div></body>`;

const assets = [
  { file: 'public/apple-touch-icon.png', width: 180, height: 180, body: touchIcon },
  { file: 'public/social-card.png', width: 1200, height: 630, body: card },
  // Transparent, at 2x, cropped to the lockup, so the README can show it on a light or dark page.
  { file: 'public/logo-light.png', width: 640, height: 140, body: lockup(light), selector: '#lockup', scale: 2, transparent: true },
  { file: 'public/logo-dark.png', width: 640, height: 140, body: lockup(dark), selector: '#lockup', scale: 2, transparent: true },
];

const browser = await launch('chromium');
try {
  for (const { file, width, height, body, selector, scale = 1, transparent = false } of assets) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    // Write the markup to a file so the @font-face file: URLs are allowed to load.
    const html = join(siteDir, 'node_modules/.cache/brand-assets', `${file.split('/').pop()}.html`);
    mkdirSync(dirname(html), { recursive: true });
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${fonts}</style>${body}`);
    await page.goto(pathToFileURL(html).href);
    await page.evaluate(() => document.fonts.ready);
    const out = join(siteDir, file);
    if (selector) await page.locator(selector).screenshot({ path: out, omitBackground: transparent });
    else await page.screenshot({ path: out, clip: { x: 0, y: 0, width, height } });
    await page.close();
    console.log(`wrote ${file}`);
  }
} finally {
  await browser.close();
}
