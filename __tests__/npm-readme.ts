import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// npm has no stylesheet that hides the dark images, so the release strips them.
const source = readFileSync('README.md', 'utf8');
const count = (text: string, fragment: string) => text.split(fragment).length - 1;
assert.ok(count(source, '#gh-dark-mode-only') > 0, 'README has dark images');
assert.equal(count(source, '#gh-dark-mode-only'), count(source, '#gh-light-mode-only'), 'images come in pairs');

const dir = mkdtempSync(join(tmpdir(), 'npm-readme-'));
try {
  copyFileSync('README.md', join(dir, 'README.md'));
  execFileSync('node', [join(process.cwd(), 'scripts/npm-readme.mjs')], { cwd: dir });
  const out = readFileSync(join(dir, 'README.md'), 'utf8');
  assert.equal(count(out, '#gh-dark-mode-only'), 0, 'no dark image is left');
  assert.equal(count(out, '-dark.png'), 0, 'no dark file is left');
  assert.equal(count(out, '<img '), count(source, '<img ') / 2, 'every light image is kept');
} finally {
  rmSync(dir, { recursive: true });
}

const workflow = readFileSync('.github/workflows/release.yml', 'utf8');
const strip = workflow.indexOf('node scripts/npm-readme.mjs');
assert.ok(strip > -1 && strip < workflow.indexOf('npm publish'), 'release strips before publishing');
console.log('npm README tests passed');
