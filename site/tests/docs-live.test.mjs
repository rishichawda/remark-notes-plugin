// The docs-live branch is what the documentation site shows. These run the script that the
// workflows use to change it, against throwaway repositories.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isNewest, pick, reset } from '../../.github/scripts/docs-live.mjs';

/** A repository on `main` with one release, tagged, and `docs-live` at that tag. */
function repo(t) {
  const dir = mkdtempSync(join(tmpdir(), 'docs-live-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
  const commit = (file, text) => {
    writeFileSync(join(dir, file), text);
    git('add', file);
    git('commit', '-qm', `Write ${file}`);
    return git('rev-parse', 'HEAD');
  };
  /** A pull request as GitHub merges it: a branch from main, joined with a merge commit. */
  const merge = (branch, file, text) => {
    git('switch', '-qc', branch, 'main');
    commit(file, text);
    git('switch', '-q', 'main');
    git('merge', '-q', '--no-ff', branch, '-m', `Merge ${branch}`);
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'test');
  git('config', 'user.email', 'test@example.test');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'core.hooksPath', '/dev/null');
  commit('page.md', 'released\n');
  commit('CHANGELOG.md', '<!-- releases -->\n\n## 3.1.1 - 2026-12-23\n\nOlder.\n');
  git('tag', 'v3.1.1');
  git('branch', 'docs-live');
  const has = (file) => existsSync(join(dir, file));
  return { dir, git, commit, merge, has, live: () => git('switch', '-q', 'docs-live') };
}

test('pick: applies only the given merge', (t) => {
  const r = repo(t);
  r.commit('unreleased.md', 'next\n');
  const sha = r.merge('fix', 'fix.md', 'fixed\n');
  r.live();
  assert.deepEqual(pick(r.dir, [sha]), { applied: [sha], skipped: [], failed: [] });
  assert.ok(r.has('fix.md'));
  assert.ok(!r.has('unreleased.md'));
});

test('pick: a second run changes nothing', (t) => {
  const r = repo(t);
  const sha = r.merge('fix', 'fix.md', 'fixed\n');
  r.live();
  pick(r.dir, [sha]);
  const head = r.git('rev-parse', 'HEAD');
  assert.deepEqual(pick(r.dir, [sha]).skipped, [sha]);
  assert.equal(r.git('rev-parse', 'HEAD'), head);
});

test('pick: a merge already released is skipped', (t) => {
  const r = repo(t);
  const sha = r.merge('fix', 'fix.md', 'fixed\n');
  r.git('branch', '-f', 'docs-live', sha);
  r.live();
  assert.deepEqual(pick(r.dir, [sha]), { applied: [], skipped: [sha], failed: [] });
});

test('pick: a conflict leaves the tree clean and the next pick still applies', (t) => {
  const r = repo(t);
  r.commit('page.md', 'unreleased\n');
  const clash = r.merge('clash', 'page.md', 'fixed on top of unreleased\n');
  const fine = r.merge('fine', 'fix.md', 'fixed\n');
  r.live();
  const result = pick(r.dir, [clash, fine]);
  assert.deepEqual(result.failed.map((f) => f.sha), [clash]);
  assert.deepEqual(result.applied, [fine]);
  assert.equal(r.git('status', '--porcelain'), '');
});

test('pick: refuses a commit that is not a two-parent merge', (t) => {
  const r = repo(t);
  const sha = r.commit('fix.md', 'squashed\n');
  r.live();
  const head = r.git('rev-parse', 'HEAD');
  const result = pick(r.dir, [sha]);
  assert.match(result.failed[0].reason, /merge commit/);
  assert.equal(r.git('rev-parse', 'HEAD'), head);
});

test('reset: the branch is the tag plus the changelog entry', (t) => {
  const r = repo(t);
  r.commit('feature.md', 'new in 3.2.0\n');
  r.git('tag', 'v3.2.0');
  r.commit('unreleased.md', 'next\n');
  r.live();
  reset(r.dir, 'v3.2.0', { date: '2026-12-30T10:00:00Z', body: 'A feature.' });
  assert.ok(r.has('feature.md'));
  assert.ok(!r.has('unreleased.md'));
  assert.match(readFileSync(join(r.dir, 'CHANGELOG.md'), 'utf8'), /## 3\.2\.0 - 2026-12-30/);
  assert.equal(r.git('rev-parse', 'HEAD^'), r.git('rev-parse', 'v3.2.0'));
});

test('newest: only the highest full version moves the site', (t) => {
  const r = repo(t);
  r.git('tag', 'v3.10.0');
  r.git('tag', 'v3.2.0');
  r.git('tag', 'v4.0.0-rc.1');
  assert.ok(isNewest(r.dir, 'v3.10.0'));
  assert.ok(!isNewest(r.dir, 'v3.2.0'));
});

test('pick: a commit that is not there fails alone', (t) => {
  const r = repo(t);
  const sha = r.merge('fix', 'fix.md', 'fixed\n');
  r.live();
  const missing = '0'.repeat(40);
  const result = pick(r.dir, [missing, sha]);
  assert.deepEqual(result.failed.map((f) => f.sha), [missing]);
  assert.deepEqual(result.applied, [sha]);
});
