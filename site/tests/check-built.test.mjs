import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { checkBuilt } from '../scripts/check-built.mjs';

const BASE = '/remark-notes-plugin';
const NOTE = '<aside class="remark-note remark-note-note" role="note" data-remark-note="note"><p>Hi</p></aside>';
const STYLE = '<style>@layer remark-notes{.remark-note{color:red}}</style>';

function page(body, head = '') {
  return `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;
}

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'check-built-'));
  for (const [rel, html] of Object.entries(files)) {
    const file = join(dir, rel);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
  return dir;
}

function run(files, notePages = ['index.html']) {
  const dir = fixture(files);
  try {
    return checkBuilt(dir, { base: BASE, notePages });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('passes a page with one style block and a note', () => {
  const result = run({
    'index.html': page(NOTE, `${STYLE}<link rel="stylesheet" href="${BASE}/_astro/a.css">`),
  });
  assert.deepEqual(result, { ok: true, failures: [] });
});

test('fails on <style>undefined', () => {
  const result = run({ 'index.html': page(NOTE, '<style>undefined</style>' + STYLE) });
  assert.equal(result.ok, false);
  assert.ok(result.failures.some((f) => f.includes('<style>undefined')));
});

test('fails on two style blocks', () => {
  const result = run({ 'index.html': page(NOTE, STYLE + STYLE) });
  assert.equal(result.ok, false);
  assert.ok(result.failures.some((f) => f.includes('@layer remark-notes')));
});

test('fails on a root-absolute asset outside base', () => {
  const result = run({
    'index.html': page(
      `<img src="/logo.png">${NOTE}`,
      `${STYLE}<link rel="stylesheet" href="/_astro/a.css">`,
    ),
  });
  assert.equal(result.ok, false);
  assert.ok(result.failures.some((f) => f.includes('/logo.png')));
  assert.ok(result.failures.some((f) => f.includes('/_astro/a.css')));
});

test('fails when a note page has no data-remark-note', () => {
  const result = run({ 'index.html': page('<p>plain</p>', STYLE) });
  assert.equal(result.ok, false);
  assert.ok(result.failures.some((f) => f.includes('data-remark-note')));
});

test('allows protocol-relative and external urls, and the bare base path', () => {
  const result = run({
    'index.html': page(
      `<a href="${BASE}/">home</a><a href="https://example.com/x">x</a><a href="//cdn.example.com/y">y</a><a href="#top">t</a>${NOTE}`,
      STYLE,
    ),
  });
  assert.deepEqual(result, { ok: true, failures: [] });
});

test('checks nested pages and reports a missing note page', () => {
  const result = run(
    { 'index.html': page(NOTE, STYLE), 'guide/index.html': page('<p>x</p>') },
    ['index.html', 'missing/index.html'],
  );
  assert.equal(result.ok, false);
  assert.ok(result.failures.some((f) => f.includes('missing/index.html')));
});

test('finds root-absolute urls that are unquoted, uppercase or in srcset', () => {
  for (const tag of ['<a href=/x>x</a>', '<a HREF="/x">x</a>', `<img srcset="${BASE}/a.png 1x, /x.png 2x">`]) {
    const result = run({ 'index.html': page(`${tag}${NOTE}`, STYLE) });
    assert.equal(result.failures.length, 1, tag);
    assert.match(result.failures[0], /root-absolute/, tag);
  }
});

test('ignores markup inside a script body, but still checks the script src', () => {
  const inline = `<script>const s = '<a href="/x">';</script>`;
  assert.equal(run({ 'index.html': page(`${inline}${NOTE}`, STYLE) }).ok, true);
  assert.equal(run({ 'index.html': page(`<script src="/x.js"></script>${NOTE}`, STYLE) }).ok, false);
});

test('allows data and mailto urls, and rejects a path that only starts like the base', () => {
  const ok = `<img src="data:image/gif;base64,AA"><a href="mailto:a@example.com">m</a><a href="${BASE}?q=1">q</a><a href="${BASE}#h">h</a>`;
  assert.equal(run({ 'index.html': page(`${ok}${NOTE}`, STYLE) }).ok, true);
  assert.equal(run({ 'index.html': page(`<a href="${BASE}-evil">e</a>${NOTE}`, STYLE) }).ok, false);
});
