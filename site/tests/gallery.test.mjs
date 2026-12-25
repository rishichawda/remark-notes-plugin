// Reads the built site (`yarn test` builds it first, see package.json). The output folder
// is Astro's default name and is joined from parts, so no local path is written out here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importLine, sampleMarkdown } from '../src/lib/snippets.mjs';

const siteDir = fileURLToPath(new URL('..', import.meta.url));
const OUT_DIR = 'dist';
const read = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const notes = read('../src/data/notes.json');
const looks = read('../src/data/looks.json');
const samples = read('../src/data/samples.json');
const nav = read('../src/data/nav.json');

const builtFile = (...parts) => join(siteDir, OUT_DIR, ...parts, 'index.html');
const builtPage = (...parts) => {
  const file = builtFile(...parts);
  assert.ok(existsSync(file), `page was not built: ${parts.join('/')}`);
  return readFileSync(file, 'utf8');
};
const decode = (html) =>
  html.replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&');
const textOf = (html) => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');

test('snippets: sampleMarkdown writes the marker, the title and a quoted body', () => {
  const md = sampleMarkdown('tip', samples.tip);
  const lines = md.split('\n');
  assert.equal(lines[0], `> [!tip] ${samples.tip.title}`);
  assert.ok(lines.every((line) => line === '>' || line.startsWith('> ')), 'every line is quoted');
  assert.ok(md.includes(`> ${samples.tip.body}`), 'the body is quoted');
});

test('snippets: importLine names the look file, and tint has none', () => {
  assert.equal(importLine('band'), "import 'remark-notes-plugin/looks/band.css'");
  assert.equal(importLine('tint'), null);
});

test('look page: each look has its own page with the seven notes in that look, its usage and its facts', async () => {
  const { lookModes, lookTokens, readLookCss } = await import('../src/lib/look-facts.mjs');
  assert.equal(looks.length, 10);
  for (const look of looks) {
    const html = builtPage('looks', look.id);
    const text = textOf(html);
    assert.ok(text.includes(look.use), `${look.id}: says when to use it`);
    const asides = [...html.matchAll(/<aside\b[^>]*\bdata-remark-note="(\w+)"[^>]*>/g)];
    assert.deepEqual(asides.map((a) => a[1]), notes.map((n) => n.type), `${look.id}: one aside per type, in order`);
    if (look.id !== 'tint') {
      assert.ok(asides.every((a) => a[0].includes(`data-variant="${look.id}"`)), `${look.id}: notes use this look`);
    }
    const usage = decode(html.match(/<code id="looks-usage">([\s\S]*?)<\/code>/)?.[1] ?? '');
    assert.ok(usage.includes("import 'remark-notes-plugin/styles.css'"), `${look.id}: core import`);
    assert.ok(usage.includes(`variant: '${look.id}'`), `${look.id}: option`);
    const line = importLine(look.id);
    if (line) assert.ok(usage.includes(line), `${look.id}: import line`);
    else assert.ok(!usage.includes('looks/tint.css'), 'tint has no stylesheet to import');
    // The facts come from the stylesheet, not from copy.
    const css = readLookCss(look.id);
    for (const name of lookTokens(css).reads) assert.ok(html.includes(`<code>${name}</code>`), `${look.id}: reads ${name}`);
    for (const mode of lookModes(css)) assert.ok(text.includes(mode), `${look.id}: mode ${mode}`);
    assert.ok(!html.includes('class="chip"') && !html.includes('lookgrid'), `${look.id}: no chip bar and no comparison grid`);
  }
});

test('guide: Choosing a look compares all ten looks and links each look page', () => {
  const html = builtPage('guides', 'choosing-a-look');
  const cards = html.match(/<article class="lookcard">/g) ?? [];
  assert.equal(cards.length, looks.length);
  for (const look of looks) assert.ok(html.includes(`/looks/${look.id}/`), `links ${look.id}`);
  assert.ok(textOf(html).includes('Reduced transparency'), 'modes table');
});

test('note page: each of the seven types has a built page with aliases and default title', () => {
  assert.equal(notes.length, 7);
  for (const note of notes) {
    const html = builtPage('notes', note.type);
    const text = textOf(html);
    assert.ok(text.includes(note.whenToUse), `${note.type}: when to use`);
    assert.ok(text.includes('Default title'), `${note.type}: default title label`);
    assert.ok(html.includes(`<code>${note.defaultTitle}</code>`), `${note.type}: default title value`);
    if (note.aliases.length === 0) assert.ok(text.includes('No aliases'), `${note.type}: says it has no aliases`);
    for (const alias of note.aliases) assert.ok(html.includes(`<code>${alias}</code>`), `${note.type}: alias ${alias}`);
    assert.ok(html.includes(`data-remark-note="${note.type}"`), `${note.type}: renders its note`);
    assert.ok(decode(html).includes(sampleMarkdown(note.type, samples[note.type]).split('\n')[0]), `${note.type}: markup snippet`);
  }
});

test('nav: every Notes and Looks link resolves to a built page', () => {
  const owned = nav.filter((group) => ['Notes', 'Looks'].includes(group.label));
  assert.deepEqual(owned.map((g) => g.label), ['Notes', 'Looks']);
  let checked = 0;
  for (const { items } of owned) {
    for (const { slug } of items) {
      const file = builtFile(...slug.split('/'));
      assert.ok(existsSync(file), `${slug} has no built page`);
      checked += 1;
    }
  }
  assert.equal(checked, notes.length + looks.length);
});

test('look facts: tokens and modes come from the look stylesheet', async () => {
  const { lookModes, lookTokens, readLookCss } = await import('../src/lib/look-facts.mjs');
  const neo = lookTokens(readLookCss('neo'));
  assert.ok(neo.reads.includes('--rn-ink') && neo.reads.includes('--rn-surface'), 'neo paints with ink and surface');
  const band = lookTokens(readLookCss('band'));
  assert.ok(!band.reads.includes('--rn-ink'), 'band does not read ink');
  assert.ok(band.sets.includes('--rn-border-mix'));
  assert.ok(lookModes(readLookCss('glass')).includes('Reduced transparency'));
  assert.ok(lookModes(readLookCss('neo')).includes('Narrow screens (480px and below)'));
  assert.deepEqual(lookModes(readLookCss('eyebrow')).slice(0, 2), ['Light and dark', 'Forced colors']);
});

test('looks: /looks/ is a redirect to the tint page, and the header has only Docs and Playground', () => {
  const html = builtPage('looks');
  assert.ok(html.includes('url=/remark-notes-plugin/looks/tint/'), '/looks/ redirects to the tint page under the site base');
  const intro = builtPage('start', 'introduction');
  const header = intro.match(/<nav class="nav-links"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
  const labels = [...header.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
  assert.deepEqual(labels, ['Docs', 'Playground']);
  assert.ok(!intro.includes('class="chip"'), 'no look chips in docs pages');
});
