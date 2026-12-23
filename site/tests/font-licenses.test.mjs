// The site serves self-hosted fonts, so it serves their copyright notices and license too.
// Reads the built site (`yarn test` builds it first).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('fonts: the built site carries the license text of every font package', () => {
  const fonts = Object.keys(JSON.parse(read('package.json')).dependencies).filter((name) => name.startsWith('@fontsource'));
  assert.ok(fonts.length > 0, 'no font packages found');
  const served = read('dist/font-licenses.txt');
  for (const name of fonts) {
    const license = read(`node_modules/${name}/LICENSE`).trim();
    assert.match(license, /SIL OPEN FONT LICENSE/, `${name}: license text is in the package`);
    assert.ok(served.includes(license), `${name}: its copyright and license are served`);
  }
});
