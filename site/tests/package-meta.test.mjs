// What npm shows for the package: the description must say what the README's first line says,
// and the keywords must include the ecosystem terms people search for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = join(fileURLToPath(new URL('..', import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8'));

test('package: the description matches the README and names the product', () => {
  assert.match(pkg.description, /^A remark plugin that turns markdown blockquotes into styled note callouts/);
  assert.ok(pkg.description.length <= 160, `description is ${pkg.description.length} characters, over the 160 that search results show`);
});

test('package: the keywords name the ecosystem and the feature, once each', () => {
  for (const word of ['remark', 'remark-plugin', 'unified', 'markdown', 'callout', 'admonition', 'blockquote', 'astro']) {
    assert.ok(pkg.keywords.includes(word), `keywords include ${word}`);
  }
  assert.equal(new Set(pkg.keywords).size, pkg.keywords.length, 'no duplicate keywords');
});
