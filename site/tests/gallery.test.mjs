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
  assert.equal(lines[0], '> [!tip] Pro tip');
  assert.ok(lines.every((line) => line === '>' || line.startsWith('> ') || line.startsWith('> [!')), 'every line is quoted');
  assert.ok(lines.includes('>'), 'a blank line in the body stays inside the quote');
  assert.ok(md.includes('> - Leave `variant` out to keep the default tint.'));
});

test('snippets: importLine names the look file, and tint has none', () => {
  assert.equal(importLine('band'), "import 'remark-notes-plugin/looks/band.css'");
  assert.equal(importLine('tint'), null);
});

test('gallery: built gallery has 6 types x 10 looks asides per scheme', () => {
  const html = builtPage('looks');
  const regions = [...html.matchAll(/<section\b[^>]*\bdata-gallery-scheme="(light|dark)"[^>]*>([\s\S]*?)<\/section>/g)];
  assert.deepEqual(regions.map((m) => m[1]), ['light', 'dark'], 'one light and one dark region, in that order');

  for (const [open, scheme, body] of regions) {
    assert.match(open, new RegExp(`data-theme="${scheme}"`), `${scheme} region carries data-theme`);
    const asides = [...body.matchAll(/<aside\b[^>]*\bdata-remark-note="(\w+)"[^>]*>/g)];
    assert.equal(asides.length, notes.length * looks.length, `${scheme}: ${notes.length} types x ${looks.length} looks`);

    for (const { id } of looks) {
      const n = asides.filter((a) => a[0].includes(`data-variant="${id}"`)).length;
      assert.equal(n, notes.length, `${scheme}: look ${id} has one aside per type`);
    }
    for (const { type } of notes) {
      const n = asides.filter((a) => a[1] === type).length;
      assert.equal(n, looks.length, `${scheme}: type ${type} has one aside per look`);
    }

    // Each cell carries the copyable markdown snippet and the import line.
    const text = decode(body);
    for (const { type } of notes) {
      const first = sampleMarkdown(type, samples[type]).split('\n')[0];
      assert.equal(text.split(first).length - 1 >= looks.length, true, `${scheme}: snippet for ${type} appears in every look`);
    }
    // Every cell, not only the look header, shows the import line (or says tint needs none).
    const cellNotes = [...body.matchAll(/<p class="gallery-note"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1]));
    for (const { id } of looks) {
      const line = importLine(id);
      if (line) {
        assert.ok(text.includes(line), `${scheme}: import line for ${id}`);
        const perCell = cellNotes.filter((note) => note.includes(`<code>${line}</code>`)).length;
        assert.equal(perCell, notes.length, `${scheme}: ${id} shows its import line in each of ${notes.length} cells`);
      }
    }
    const tintCells = cellNotes.filter((note) => note.includes('needs no import')).length;
    assert.ok(tintCells >= notes.length, `${scheme}: each tint cell says it needs no import`);
  }
});

test('look page: each of the ten looks has a built page with its import line', () => {
  assert.equal(looks.length, 10);
  for (const look of looks) {
    const html = builtPage('looks', look.id);
    const text = textOf(html);
    assert.ok(text.includes(look.name), `${look.id}: name`);
    assert.ok(text.includes(look.summary), `${look.id}: summary`);
    for (const part of look.parts) assert.ok(html.includes(`>${part}<`), `${look.id}: part ${part}`);
    assert.ok(html.includes('data-remark-note'), `${look.id}: renders notes`);
    assert.ok(html.includes(`data-variant="${look.id}"`), `${look.id}: renders notes in this look`);
    const line = importLine(look.id);
    if (line) assert.ok(decode(html).includes(line), `${look.id}: import line`);
    else {
      assert.ok(text.includes('needs no import'), 'tint says it needs no import');
      assert.ok(!decode(html).includes('looks/tint.css'), 'tint has no stylesheet to import');
    }
  }
});

test('note page: each of the six types has a built page with aliases and default title', () => {
  assert.equal(notes.length, 6);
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
  assert.equal(checked, notes.length + looks.length + 1);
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
