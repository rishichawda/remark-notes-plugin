// The repository commits its Yarn release and points both Yarn projects at it, so installs
// and CI never download Yarn. The root package.json pins the release by sha512; these tests
// keep the committed file, the pin and the two .yarnrc.yml files in step, and keep the
// workflows from going back to a download.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = fileURLToPath(new URL('..', import.meta.url));
const rootDir = join(siteDir, '..');
const pin = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8')).packageManager;
const [, version, sha512] = pin.match(/^yarn@([\d.]+)\+sha512\.([0-9a-f]+)$/) ?? [];

const yarnPath = (dir) => readFileSync(join(dir, '.yarnrc.yml'), 'utf8').match(/^yarnPath:\s*(\S+)\s*$/m)?.[1];

test('toolchain: the root package.json pins Yarn by version and sha512', () => {
  assert.ok(version && sha512, `packageManager is "yarn@<version>+sha512.<hash>": ${pin}`);
});

test('toolchain: both Yarn projects point at the same committed release', () => {
  const expected = resolve(rootDir, `.yarn/releases/yarn-${version}.cjs`);
  for (const dir of [rootDir, siteDir]) {
    const path = yarnPath(dir);
    assert.ok(path, `${dir}/.yarnrc.yml sets yarnPath`);
    assert.equal(resolve(dir, path), expected, `${dir}/.yarnrc.yml yarnPath resolves to the pinned release`);
  }
});

test('toolchain: the committed release is the pinned one', () => {
  const file = resolve(rootDir, `.yarn/releases/yarn-${version}.cjs`);
  assert.ok(existsSync(file), `${file} exists`);
  const actual = createHash('sha512').update(readFileSync(file)).digest('hex');
  assert.equal(actual, sha512, 'sha512 of the committed release equals the packageManager pin');
});

test('toolchain: the workflows use the committed Yarn and never download one with corepack', () => {
  const dir = join(rootDir, '.github/workflows');
  const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));
  assert.ok(files.length >= 4, `found ${files.length} workflows`);
  for (const f of files) {
    assert.ok(!/corepack\s+enable/.test(readFileSync(join(dir, f), 'utf8')), `${f} does not run corepack enable`);
  }
});
