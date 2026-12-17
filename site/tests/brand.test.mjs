// Brand assets in the built site: the header mark, the favicon and touch icon, and the social
// card with its Open Graph and Twitter tags. Reads dist/ (`yarn test` builds it first).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = fileURLToPath(new URL('..', import.meta.url));
const dist = join(siteDir, 'dist');
const config = (await import('../astro.config.mjs')).default;
const origin = `${config.site}${config.base}`;

const html = (page) => readFileSync(join(dist, page, 'index.html'), 'utf8');
const pages = ['', 'start/get-started', 'notes/tip', 'looks/tint', 'reference/options'];
const tags = (doc, re) => [...doc.matchAll(re)].map((m) => m[0]);

/** Width and height from a PNG's IHDR chunk. */
function pngSize(file) {
  const buf = readFileSync(file);
  assert.equal(buf.subarray(1, 4).toString(), 'PNG', `${file} is a PNG`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

test('brand: the header mark is the wide mark, decorative, and follows the theme', () => {
  const brand = html('').match(/<a class="brand"[\s\S]*?<\/a>/)?.[0];
  assert.ok(brand, 'found the brand link in the header');
  const svg = brand.match(/<svg[^>]*>/)?.[0] ?? '';
  assert.match(svg, /viewBox="0 0 50 36"/, 'mark uses the 25:18 box');
  assert.match(svg, /aria-hidden="true"/, 'mark is hidden from assistive tech');
  for (const hue of ['note', 'tip', 'warning', 'important']) {
    assert.ok(brand.includes(`var(--h-${hue})`), `mark uses the ${hue} hue token`);
  }
  assert.ok(brand.includes('currentColor'), 'brackets follow the text color');
});

test('brand: the favicon is a square SVG that switches for dark mode', () => {
  const svg = readFileSync(join(dist, 'favicon.svg'), 'utf8');
  assert.match(svg, /viewBox="0 0 36 36"/, 'favicon is square');
  assert.match(svg, /prefers-color-scheme:\s*dark/, 'favicon has a dark scheme rule');
  assert.ok(!/<script/i.test(svg), 'favicon has no script');
});

test('brand: the touch icon and social card exist at their sizes', () => {
  assert.deepEqual(pngSize(join(dist, 'apple-touch-icon.png')), { width: 180, height: 180 });
  assert.deepEqual(pngSize(join(dist, 'social-card.png')), { width: 1200, height: 630 });
});

test('brand: every checked page carries one social card with absolute URLs and a size', () => {
  const want = `${origin}/social-card.png`;
  for (const page of pages) {
    const doc = html(page);
    const og = tags(doc, /<meta[^>]*property="og:image"[^>]*>/g);
    const tw = tags(doc, /<meta[^>]*name="twitter:image"[^>]*>/g);
    assert.equal(og.length, 1, `${page || 'home'}: one og:image, found ${og.length}`);
    assert.ok(og[0].includes(`content="${want}"`), `${page || 'home'}: og:image is ${want}: ${og[0]}`);
    assert.equal(tw.length, 1, `${page || 'home'}: one twitter:image, found ${tw.length}`);
    assert.ok(tw[0].includes(`content="${want}"`), `${page || 'home'}: twitter:image is ${want}`);
    assert.match(doc, /<meta[^>]*property="og:image:width"[^>]*content="1200"/, `${page || 'home'}: og:image:width`);
    assert.match(doc, /<meta[^>]*property="og:image:height"[^>]*content="630"/, `${page || 'home'}: og:image:height`);
    const alt = doc.match(/<meta[^>]*property="og:image:alt"[^>]*content="([^"]+)"/)?.[1] ?? '';
    assert.ok(alt.length >= 20 && alt.length <= 200, `${page || 'home'}: og:image:alt is ${alt.length} characters`);
    const card = tags(doc, /<meta[^>]*name="twitter:card"[^>]*>/g);
    assert.equal(card.length, 1, `${page || 'home'}: one twitter:card, found ${card.length}`);
    assert.ok(card[0].includes('summary_large_image'), `${page || 'home'}: twitter:card is summary_large_image`);
  }
});

test('brand: pages link the touch icon under the base path', () => {
  for (const page of pages) {
    const link = tags(html(page), /<link[^>]*rel="apple-touch-icon"[^>]*>/g);
    assert.equal(link.length, 1, `${page || 'home'}: one apple-touch-icon link`);
    assert.ok(link[0].includes(`href="${config.base}/apple-touch-icon.png"`), `${page || 'home'}: ${link[0]}`);
  }
});

test('brand: the README shows the logo, light and dark, from files the docs site serves', () => {
  const readme = readFileSync(join(siteDir, '..', 'README.md'), 'utf8');
  const picture = readme.match(/<picture>[\s\S]*?<\/picture>/)?.[0];
  assert.ok(picture, 'README has a <picture> element');
  const dark = picture.match(/<source media="\(prefers-color-scheme: dark\)" srcset="([^"]+)"/)?.[1];
  const light = picture.match(/<img [^>]*src="([^"]+)"/)?.[1];
  assert.match(picture, /<img [^>]*alt="remark notes"/, 'the fallback image has alt text');
  for (const [name, url] of [['dark', dark], ['light', light]]) {
    assert.ok(url?.startsWith(`${origin}/`), `${name} logo URL is on the docs site: ${url}`);
    const file = join(dist, url.slice(origin.length + 1));
    assert.ok(existsSync(file), `${name} logo is served at ${url}`);
    assert.equal(pngSize(file).width, 1172, `${name} logo is the 1172 px lockup`);
  }
  assert.notEqual(dark, light, 'dark and light use different files');
});

test('brand: every docs-site link and image in the README exists in the built site', () => {
  const readme = readFileSync(join(siteDir, '..', 'README.md'), 'utf8');
  const urls = [...new Set([...readme.matchAll(/https:\/\/rishichawda\.github\.io\/remark-notes-plugin[^\s)"']*/g)].map((m) => m[0]))];
  assert.ok(urls.length >= 15, `README links to the docs site ${urls.length} times`);
  for (const url of urls) {
    const path = url.slice(origin.length).split('#')[0].replace(/^\//, '');
    const file = path === '' || path.endsWith('/') ? join(dist, path, 'index.html') : join(dist, path);
    assert.ok(existsSync(file), `${url} is not in the built site (${file})`);
  }
});
