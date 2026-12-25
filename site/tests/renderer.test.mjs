import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { remarkNotesSanitizeSchema } from 'remark-notes-plugin/browser';
import { renderNotes as renderBuild } from '../src/lib/render-build.ts';
import { renderNotes as renderBrowser } from '../src/lib/render-browser.ts';

const data = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));
const notes = data('notes');
const looks = data('looks');
const samples = data('samples');
const nav = data('nav');

// The plugin's own type and look lists, read from the sanitize schema it exports.
const aside = remarkNotesSanitizeSchema.attributes.aside;
const listFor = (attr) => aside.find((rule) => Array.isArray(rule) && rule[0] === attr).slice(1);
const pluginTypes = listFor('dataRemarkNote');
const pluginVariants = listFor('dataVariant');

const quote = (text) => text.split('\n').map((line) => (line ? `> ${line}` : '>')).join('\n');
const sampleMarkdown = (type) => `> [!${type}] ${samples[type].title}\n${quote(samples[type].body)}`;
const countOf = (text, needle) => text.split(needle).length - 1;

test('renderers: build and browser renderers give identical HTML for every sample and every look', async () => {
  assert.equal(Object.keys(samples).length, 7, 'one sample per type');
  assert.equal(looks.length, 10, 'ten looks');
  for (const look of looks) {
    for (const type of Object.keys(samples)) {
      const markdown = sampleMarkdown(type);
      const options = { variant: look.id };
      const fromBuild = await renderBuild(markdown, options);
      const fromBrowser = await renderBrowser(markdown, options);
      assert.equal(fromBuild, fromBrowser, `${type} in ${look.id}`);
      assert.ok(fromBuild.includes(`data-remark-note="${type}"`), `${type} in ${look.id}: note rendered`);
      assert.ok(fromBuild.includes(`data-variant="${look.id}"`), `${type} in ${look.id}: look written`);
      assert.ok(fromBuild.includes(samples[type].title), `${type} in ${look.id}: sample title shown`);
      assert.ok(!fromBuild.includes('<style'), `${type} in ${look.id}: no style element`);
    }
  }
});

test('renderers: injectStyles true is overridden, both renderers emit no style element', async () => {
  const markdown = '> [!note]\n> body';
  for (const render of [renderBuild, renderBrowser]) {
    const html = await render(markdown, { injectStyles: true });
    assert.ok(html.includes('<aside'), 'note rendered');
    assert.ok(!html.includes('<style'), 'no style element');
  }
});

test('renderer: raw script and onerror HTML in a note body does not appear in the output', async () => {
  const markdown = [
    '> [!warning] Careful',
    '> Safe text before.',
    '>',
    '> <script>window.__pwned = 1</script>',
    '>',
    '> <img src="x" onerror="window.__pwned = 2"> Safe text after.',
  ].join('\n');
  for (const render of [renderBuild, renderBrowser]) {
    const html = await render(markdown);
    assert.ok(html.includes('<aside'), 'the note is still rendered');
    assert.ok(html.includes('Careful'), 'the title is kept');
    assert.ok(html.includes('Safe text before.'), 'safe text before is kept');
    assert.ok(html.includes('Safe text after.'), 'text after a dropped tag is kept');
    assert.ok(!html.includes('<script'), 'no script element');
    assert.ok(!html.includes('onerror'), 'no onerror attribute');
    assert.ok(!html.includes('<img'), 'no raw img element');
    assert.ok(!html.includes('__pwned'), 'script text is dropped');
  }
});

test('renderer: empty input returns an empty string', async () => {
  for (const render of [renderBuild, renderBrowser]) {
    assert.equal(await render(''), '');
  }
});

test('renderer: unknown [!type] stays a blockquote', async () => {
  for (const render of [renderBuild, renderBrowser]) {
    const html = await render('> [!nonsense] Title\n> body');
    assert.ok(html.startsWith('<blockquote>'), html);
    assert.ok(html.includes('[!nonsense] Title'), 'the marker text is kept');
    assert.ok(!html.includes('<aside'), 'no note');
  }
});

test('renderer: input with no marker returns plain paragraphs', async () => {
  for (const render of [renderBuild, renderBrowser]) {
    assert.equal(await render('first\n\nsecond'), '<p>first</p>\n<p>second</p>');
  }
});

test('renderer: a 200 KB input resolves without throwing', async () => {
  const block = '> [!tip] Sized\n> A body line with `code` in it.\n\n';
  const count = Math.ceil((200 * 1024) / block.length);
  const markdown = block.repeat(count);
  assert.ok(markdown.length >= 200 * 1024);
  for (const render of [renderBuild, renderBrowser]) {
    const html = await render(markdown);
    assert.equal(countOf(html, '<aside'), count, 'every note rendered');
  }
});

test("data: notes.json covers the seven types in the plugin's type list and looks.json covers every NOTE_VARIANTS entry", () => {
  assert.equal(pluginTypes.length, 7);
  assert.deepEqual(notes.map((n) => n.type), pluginTypes, 'same types, same order');
  assert.deepEqual(looks.map((l) => l.id).sort(), [...pluginVariants].sort(), 'same looks');
  assert.deepEqual(Object.keys(samples).sort(), [...pluginTypes].sort(), 'a sample per type');

  const slugs = new Set(nav.flatMap((group) => group.items.map((item) => item.slug)));
  const labelOf = new Map(nav.flatMap((group) => group.items.map((item) => [item.slug, item.label])));
  for (const note of notes) {
    assert.ok(slugs.has(`notes/${note.type}`), `nav has notes/${note.type}`);
    assert.equal(labelOf.get(`notes/${note.type}`), note.title, `${note.type}: title matches nav label`);
    assert.ok(note.whenToUse.trim().length > 0, `${note.type}: whenToUse`);
    assert.ok(Array.isArray(note.aliases));
  }
  for (const look of looks) {
    assert.ok(slugs.has(`looks/${look.id}`), `nav has looks/${look.id}`);
    assert.equal(labelOf.get(`looks/${look.id}`), look.name, `${look.id}: name matches nav label`);
    assert.ok(look.summary.trim().length > 0, `${look.id}: summary`);
    assert.ok(look.parts.length > 0, `${look.id}: parts`);
  }
  for (const [type, sample] of Object.entries(samples)) {
    assert.ok(sample.title.trim() && sample.body.trim(), `${type}: sample has title and body`);
  }
});

// The plugin's alias table. The package exports map hides it, but a file URL next to the
// resolved entry is not subject to the map.
const { NOTE_ALIASES } = await import(new URL('./lib/validation.js', import.meta.resolve('remark-notes-plugin')).href);
const sortedEntries = (map) => Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
const aliasMapOf = (noteList) =>
  Object.fromEntries(noteList.flatMap((note) => note.aliases.map((alias) => [alias, note.type])));
const assertAliasesMatchPlugin = (noteList) =>
  assert.deepEqual(sortedEntries(aliasMapOf(noteList)), sortedEntries(NOTE_ALIASES));

test('data: notes.json aliases equal the plugin alias table, none missing and none extra', () => {
  assert.ok(Object.keys(NOTE_ALIASES).length > 0, 'the plugin alias table was read');
  assertAliasesMatchPlugin(notes);
});

test('data: the alias comparison fails on a missing alias and on an extra alias', () => {
  const withoutOne = notes.map((n) => ({ ...n, aliases: n.aliases.filter((a) => a !== 'danger') }));
  assert.throws(() => assertAliasesMatchPlugin(withoutOne), assert.AssertionError, 'missing alias');

  const withExtra = notes.map((n) => (n.type === 'tip' ? { ...n, aliases: [...n.aliases, 'pointer'] } : n));
  assert.throws(() => assertAliasesMatchPlugin(withExtra), assert.AssertionError, 'extra alias');

  const wrongType = notes.map((n) => {
    if (n.type === 'warning') return { ...n, aliases: n.aliases.filter((a) => a !== 'error') };
    if (n.type === 'note') return { ...n, aliases: [...n.aliases, 'error'] };
    return n;
  });
  assert.throws(() => assertAliasesMatchPlugin(wrongType), assert.AssertionError, 'alias under the wrong type');
});

test('data: every alias in notes.json resolves to its type through the real plugin', async () => {
  let checked = 0;
  for (const note of notes) {
    for (const alias of note.aliases) {
      for (const marker of [alias, alias.toUpperCase()]) {
        for (const render of [renderBuild, renderBrowser]) {
          const html = await render(`> [!${marker}]\n> body`);
          assert.ok(html.includes(`remark-note-${note.type}`), `${marker} gives the ${note.type} class`);
          assert.ok(html.includes(`data-remark-note="${note.type}"`), `${marker} gives data-remark-note ${note.type}`);
        }
      }
      checked++;
    }
  }
  assert.ok(checked > 0, 'at least one alias checked');
  const aliases = notes.flatMap((n) => n.aliases);
  assert.equal(new Set(aliases).size, aliases.length, 'no alias listed twice');
});

test('data: defaultTitle is the title the plugin shows for a marker with no title', async () => {
  for (const note of notes) {
    const html = await renderBuild(`> [!${note.type}]\n> body`);
    assert.ok(
      html.includes(`data-remark-part="title">${note.defaultTitle}</span>`),
      `${note.type}: default title ${note.defaultTitle}`,
    );
  }
});

test('data: looks.json parts are the data-remark-part values the look stylesheet selects', () => {
  const cssFor = (id) => {
    const specifier = id === 'tint' ? 'remark-notes-plugin/styles.css' : `remark-notes-plugin/looks/${id}.css`;
    return readFileSync(fileURLToPath(import.meta.resolve(specifier)), 'utf8');
  };
  for (const look of looks) {
    const css = cssFor(look.id);
    const found = [...new Set([...css.matchAll(/data-remark-part=["']?([a-z]+)/g)].map((m) => m[1]))].sort();
    assert.deepEqual([...look.parts].sort(), found, `${look.id}: parts match the stylesheet`);
  }
});

test('renderers: a javascript: URL never becomes a link or an image source', async () => {
  const markdown = '> [!note]\n> [x](javascript:alert(1)) ![y](JavaScript:alert(2)) [ok](https://example.com) [rel](/a)';
  for (const render of [renderBuild, renderBrowser]) {
    const html = await render(markdown);
    assert.doesNotMatch(html, /javascript:/i);
    assert.ok(html.includes('href="https://example.com"'), 'https link is kept');
    assert.ok(html.includes('href="/a"'), 'relative link is kept');
  }
});
