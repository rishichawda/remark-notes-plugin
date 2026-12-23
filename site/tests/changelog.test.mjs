// The changelog is one file in the repository, CHANGELOG.md. A workflow adds each release to it
// and the docs site renders it, so these tests cover the script that edits it, the file's shape
// and the site page that reads it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applyRelease, normalizeBody, versionOf } from '../../.github/scripts/changelog-entry.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const file = readFileSync(`${root}CHANGELOG.md`, 'utf8');

test('changelog: a tag with or without v names the same version', () => {
  assert.equal(versionOf('v2.1.0'), '2.1.0');
  assert.equal(versionOf('2.0.1'), '2.0.1');
});

test('changelog: release notes drop repeated headings and sit under the version heading', () => {
  const body = "## What's Changed\n## What's Changed\n* One change by @someone in https://example.test/1\n\n\n\n**Full Changelog**: https://example.test/compare";
  assert.equal(
    normalizeBody(body),
    "### What's Changed\n* One change by @someone in https://example.test/1\n\n**Full Changelog**: https://example.test/compare",
  );
});

test('changelog: a new release goes above the older ones', () => {
  const before = '# Changelog\n\n<!-- releases -->\n\n## 1.0.0 - 2025-04-04\n\nFirst release.\n';
  const after = applyRelease(before, { version: '1.1.0', date: '2025-05-01', body: 'A fix.' });
  assert.ok(after.indexOf('## 1.1.0 - 2025-05-01') < after.indexOf('## 1.0.0 - 2025-04-04'));
  assert.match(after, /## 1\.1\.0 - 2025-05-01\n\nA fix\.\n/);
});

test('changelog: a draft section keeps its text and only gets the release date', () => {
  const before = '<!-- releases -->\n\n## 3.0.0 - Unreleased\n\nWritten ahead of the release.\n\n## 2.1.0 - 2026-09-11\n\nOlder.\n';
  const after = applyRelease(before, { version: '3.0.0', date: '2026-12-20', body: 'Generated notes that must not replace the draft.' });
  assert.match(after, /## 3\.0\.0 - 2026-12-20\n\nWritten ahead of the release\./);
  assert.ok(!after.includes('Generated notes'));
  assert.equal(after.match(/## 3\.0\.0/g).length, 1);
});

test('changelog: running the same release twice adds it once', () => {
  const before = '<!-- releases -->\n\n## 1.0.0 - 2025-04-04\n\nFirst release.\n';
  const release = { version: '1.1.0', date: '2025-05-01', body: 'A fix.' };
  const once = applyRelease(before, release);
  assert.equal(applyRelease(once, release), once);
});

test('changelog: an empty release body still gets an entry', () => {
  const after = applyRelease('<!-- releases -->\n', { version: '1.0.1', date: '2025-04-04', body: '' });
  assert.match(after, /## 1\.0\.1 - 2025-04-04\n\nNo notes were written for this release\./);
});

test('changelog: CHANGELOG.md lists every published release, newest first, each with a date', () => {
  const versions = [...file.matchAll(/^## (\d+\.\d+\.\d+) - (\S+)$/gm)];
  assert.ok(file.includes('<!-- releases -->'), 'the marker line the workflow inserts after');
  const listed = versions.map((m) => m[1]);
  const history = ['3.1.1', '3.1.0', '3.0.0', '2.1.0', '2.0.1', '2.0.0', '1.0.2', '1.0.1', '1.0.0'];
  assert.deepEqual(listed.slice(-history.length), history);
  const newestFirst = [...listed].sort((x, y) => y.localeCompare(x, 'en', { numeric: true }));
  assert.deepEqual(listed, [...new Set(newestFirst)], 'newest first, each once');
  for (const [, version, date] of versions) {
    assert.match(date, /^(\d{4}-\d{2}-\d{2}|Unreleased)$/, `${version} has a date`);
  }
});

test('changelog: the site shows CHANGELOG.md, not a copy of it', () => {
  assert.ok(!existsSync(`${root}site/src/content/docs/reference/changelog.md`), 'no hand-written copy under docs');
  const page = readFileSync(`${root}site/src/pages/reference/changelog.astro`, 'utf8');
  assert.match(page, /CHANGELOG\.md|changelog/i);
});

const workflow = (name) => readFileSync(new URL(`../../.github/workflows/${name}`, import.meta.url), 'utf8');

test('deploy: the documentation is published for a release, never for a push', () => {
  const triggers = workflow('deploy-docs.yml').split(/^permissions:/m)[0];
  assert.doesNotMatch(triggers, /^\s+(push|pull_request|schedule):/m);
  assert.match(triggers, /^\s+workflow_dispatch:/m);
  assert.match(workflow('changelog.yml'), /release:\s+types: \[published\]/);
});

test('deploy: a release starts the deploy even when the changelog already lists it', () => {
  const run = workflow('changelog.yml').split('- name: Commit and push')[1].split('run: |')[1];
  assert.match(run, /gh workflow run docs-now\.yml --ref main/);
  assert.doesNotMatch(run, /exit 0/, 'an early exit would skip the deploy');
});

test('deploy: the site is built from docs-live', () => {
  const deploy = workflow('deploy-docs.yml');
  assert.match(deploy, /ref: docs-live/);
  assert.match(deploy, /^\s+workflow_call:/m);
});

test('deploy: docs-now publishes only after the site tests pass', () => {
  const docsNow = workflow('docs-now.yml');
  const at = ['docs-live.mjs" pick', 'yarn test', 'yarn a11y', 'git push'].map((s) => docsNow.indexOf(s));
  assert.ok(at.every((i) => i > -1), `every step is there: ${at}`);
  assert.deepEqual(at, [...at].sort((x, y) => x - y), 'pick, test, a11y, then push');
  assert.match(docsNow, /^  push:\n    branches: \[main\]/m);
  // GitHub blocks this event on public repositories unless an Actions policy allows it.
  assert.doesNotMatch(docsNow, /^\s+pull_request(_target)?:/m);
  assert.match(docsNow, /group: docs-live/);
  assert.match(docsNow, /uses: \.\/\.github\/workflows\/deploy-docs\.yml/);
  assert.doesNotMatch(docsNow, /--force|head\.sha|head\.ref/, 'no forced push, and no pull request code runs');
});

test('deploy: only the latest full release resets docs-live', () => {
  const changelog = workflow('changelog.yml');
  assert.match(changelog, /group: docs-live/);
  assert.match(changelog, /docs-live\.mjs" reset/);
  assert.match(changelog, /docs-live\.mjs newest/);
  assert.match(changelog, /prerelease/);
});

test('deploy: a waiting run is never replaced by a later one', () => {
  for (const name of ['docs-now.yml', 'changelog.yml']) {
    assert.match(workflow(name), /group: docs-live\n  cancel-in-progress: false\n  queue: max/, name);
  }
});

test('deploy: the release run can commit to docs-live when main already lists the release', () => {
  const run = workflow('changelog.yml').split('- name: Commit and push')[1];
  assert.ok(run.indexOf('git config user.email') < run.indexOf('git diff --quiet'), 'identity is set on every path');
});

test('changelog: a patch on an older line goes below the newer releases', () => {
  const before = '<!-- releases -->\n\n## 3.2.0 - 2026-12-30\n\nNewer.\n\n## 3.0.0 - 2026-12-17\n\nOlder.\n';
  const after = applyRelease(before, { version: '3.0.1', date: '2027-01-02', body: 'A patch.' });
  assert.deepEqual([...after.matchAll(/^## (\S+)/gm)].map((m) => m[1]), ['3.2.0', '3.0.1', '3.0.0']);
});

test('deploy: only the deploy job of docs-now may publish Pages', () => {
  const [top, jobs] = workflow('docs-now.yml').split(/^jobs:/m);
  assert.doesNotMatch(top, /pages: write|id-token: write/);
  assert.match(jobs.split(/^  deploy:/m)[1], /pages: write[\s\S]*id-token: write/);
});
