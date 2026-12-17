// Tests for the docs pages under src/content/docs. The expected lists (options, tokens,
// parts) are read from the plugin's own source files at test time, so a page cannot fall
// behind the code. The nav test reads the built site (`yarn test` builds it first).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = fileURLToPath(new URL('..', import.meta.url));
const rootDir = join(siteDir, '..');
const docsDir = join(siteDir, 'src/content/docs');
const OUT_DIR = 'dist';
const nav = JSON.parse(readFileSync(new URL('../src/data/nav.json', import.meta.url), 'utf8'));

const readPage = (slug) => {
  const file = ['.md', '.mdx'].map((ext) => join(docsDir, `${slug}${ext}`)).find((f) => existsSync(f));
  assert.ok(file, `page is missing: src/content/docs/${slug}.md or .mdx`);
  return readFileSync(file, 'utf8');
};

function mdFiles(dir) {
  const found = [];
  if (!existsSync(dir)) return found;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...mdFiles(full));
    else if (/\.mdx?$/.test(entry.name)) found.push(full);
  }
  return found;
}

/** Property names of `interface RemarkNotesOptions` in lib/types/options.ts. */
function optionNames() {
  const src = readFileSync(join(rootDir, 'lib/types/options.ts'), 'utf8');
  const body = src.match(/export interface RemarkNotesOptions \{([\s\S]*?)\n\}/)?.[1];
  assert.ok(body, 'found interface RemarkNotesOptions');
  // A property sits at the interface's own indent (4 spaces); doc comments and examples are indented deeper or start with `*`.
  const names = [...body.matchAll(/^ {4}(\w+)\??:/gm)].map((m) => m[1]);
  assert.ok(names.length >= 5, `parsed ${names.length} option names`);
  return names;
}

/** Public `--rn-*` tokens named in styles.css (the private `--_rn-*` twins do not match). */
function publicTokens() {
  const css = readFileSync(join(rootDir, 'styles.css'), 'utf8');
  const names = new Set([...css.matchAll(/(?<![\w-])(--rn-[a-z]+(?:-[a-z]+)*)/g)].map((m) => m[1]));
  assert.ok(names.size >= 15, `parsed ${names.size} tokens`);
  return [...names].sort();
}

/** Values of `data-remark-part` the plugin writes (node-structure.ts) and the CSS selects. */
function partNames() {
  const sources = ['lib/node-structure.ts', 'styles.css', ...readdirSync(join(rootDir, 'looks')).map((f) => `looks/${f}`)];
  const names = new Set();
  for (const file of sources) {
    const text = readFileSync(join(rootDir, file), 'utf8');
    for (const m of text.matchAll(/data-remark-part="(\w+)"/g)) names.add(m[1]);
    for (const m of text.matchAll(/dataRemarkPart:\s*'(\w+)'/g)) names.add(m[1]);
  }
  assert.ok(names.size >= 4, `parsed ${names.size} parts`);
  return [...names].sort();
}

test('docs: every option in RemarkNotesOptions appears in reference/options', () => {
  const page = readPage('reference/options');
  for (const name of optionNames()) {
    assert.ok(page.includes(`\`${name}\``), `reference/options does not mention \`${name}\``);
  }
});

test('docs: every public --rn-* token in styles.css appears in reference/tokens', () => {
  const page = readPage('reference/tokens');
  for (const name of publicTokens()) {
    assert.ok(page.includes(`\`${name}\``), `reference/tokens does not mention \`${name}\``);
  }
});

test('docs: every data-remark-part value appears in reference/parts', () => {
  const page = readPage('reference/parts');
  for (const name of partNames()) {
    assert.ok(page.includes(`\`${name}\``), `reference/parts does not mention \`${name}\``);
  }
});

test('docs: every nav.json link resolves to a built page', () => {
  for (const group of nav) {
    for (const { slug } of group.items) {
      const file = join(siteDir, OUT_DIR, ...slug.split('/'), 'index.html');
      assert.ok(existsSync(file), `${group.label}: ${slug} was not built`);
    }
  }
});

test('docs: no tracked page mentions local or private paths', () => {
  // '.astro' is the local cache dir; a bare '.astro' would also match Astro's public domain names.
  const banned = ['/Users', '.astro'];
  const files = mdFiles(docsDir);
  assert.ok(files.length > 0, 'there are docs pages to scan');
  for (const file of files) {
    // MDX import lines name components (`.astro` files in the repo); they are not page text.
    const text = readFileSync(file, 'utf8').replace(/^import .* from .*$/gm, '');
    for (const word of banned) {
      assert.ok(!text.includes(word), `${relative(siteDir, file)} mentions ${word}`);
    }
  }
});

test('docs: every page has a title and description', () => {
  const files = mdFiles(docsDir);
  assert.ok(files.length > 0, 'there are docs pages');
  for (const file of files) {
    const front = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1];
    assert.ok(front, `${relative(siteDir, file)} has frontmatter`);
    assert.match(front, /^title:\s*\S/m, `${relative(siteDir, file)} has a title`);
    assert.match(front, /^description:\s*\S/m, `${relative(siteDir, file)} has a description`);
  }
});

test('docs: every nav.json page for Start, Frameworks, Guides and Reference has a source file', () => {
  const owned = nav.filter((group) => ['Start', 'Frameworks', 'Guides', 'Reference'].includes(group.label));
  assert.equal(owned.length, 4);
  for (const group of owned) {
    for (const { slug } of group.items) {
      // A page is a docs entry, or a route under src/pages when it renders something else (the Changelog).
      if (existsSync(join(siteDir, 'src/pages', `${slug}.astro`))) continue;
      readPage(slug);
    }
  }
});

test('docs: public pages do not describe how the docs were built or tested', () => {
  // Docs are product documentation. Wording about our own checks, builds or gaps belongs in
  // internal notes, so a page states what the product does and nothing about how we found out.
  const phrases = [
    /\bwas(?: not|n't)? (?:checked|tested|measured|verified|built)\b/i,
    /\bwere(?: not|n't)? (?:checked|tested|measured|verified|built)\b/i,
    /\bnot (?:checked|tested|covered|verified)\b/i,
    /\bno build was run\b/i,
    /\bpre-release\b/i,
    /\bwe (?:built|tested|checked|ran|measured|verified)\b/i,
    /\bhas not been (?:checked|tested|verified)\b/i,
  ];
  for (const file of mdFiles(docsDir)) {
    const text = readFileSync(file, 'utf8').replace(/^import .* from .*$/gm, '').replace(/```[\s\S]*?```/g, '');
    for (const phrase of phrases) {
      const hit = text.match(phrase);
      assert.ok(!hit, `${relative(siteDir, file)} says "${hit?.[0]}", which describes our process`);
    }
  }
});

test('docs: search titles and descriptions are unique and fit a results page', () => {
  const titles = new Map();
  const descriptions = new Map();
  for (const file of mdFiles(docsDir)) {
    const front = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/)[1];
    const name = relative(siteDir, file);
    const description = front.match(/^description:\s*(.+)$/m)[1];
    // The page's <title> is its head title entry when it has one, else its title.
    const title = front.match(/tag: title\n\s+content: (.+)$/m)?.[1] ?? front.match(/^title:\s*(.+)$/m)[1];
    assert.ok(title.length <= 70, `${name}: the search title is ${title.length} characters, over 70`);
    assert.ok(description.length <= 160, `${name}: the description is ${description.length} characters, over 160`);
    assert.ok(!titles.has(title), `${name} repeats the search title of ${titles.get(title)}`);
    assert.ok(!descriptions.has(description), `${name} repeats the description of ${descriptions.get(description)}`);
    titles.set(title, name);
    descriptions.set(description, name);
  }
});

test('docs: the home page has a search title that names the package and a description that fits', () => {
  const html = readFileSync(join(siteDir, OUT_DIR, 'index.html'), 'utf8');
  const title = html.match(/<title>([^<]*)<\/title>/)[1];
  const description = html.match(/<meta name="description" content="([^"]*)"/)[1];
  assert.ok(title.includes('remark-notes-plugin'), `the home title names the package: ${title}`);
  assert.ok(title.length <= 70, `the home title is ${title.length} characters`);
  assert.ok(description.length <= 160, `the home description is ${description.length} characters`);
});
