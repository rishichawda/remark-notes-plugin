// Changes the docs-live branch, which is what the documentation site shows. The workflows run
// this from a checkout of main with the working directory set to a docs-live worktree.
//   pick <sha...>  apply merged docs-only pull requests (their merge commits, oldest first)
//   newest <tag>   succeed if no full release is higher
//   reset <tag>    make the branch the released tag plus its changelog entry
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { applyRelease, versionOf } from './changelog-entry.mjs';

const run = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: 'pipe' }).trim();

const succeeds = (dir, ...args) => {
  try {
    run(dir, ...args);
    return true;
  } catch {
    return false;
  }
};

const isApplied = (dir, sha) =>
  succeeds(dir, 'merge-base', '--is-ancestor', sha, 'HEAD') ||
  run(dir, 'log', '--format=%H', '--fixed-strings', `--grep=(cherry picked from commit ${sha})`) !== '';

/**
 * @param {string} dir docs-live worktree
 * @param {string[]} shas merge commits, oldest first
 */
export function pick(dir, shas) {
  const result = { applied: [], skipped: [], failed: [] };
  for (const sha of shas) {
    if (!succeeds(dir, 'cat-file', '-e', `${sha}^{commit}`)) {
      result.failed.push({ sha, reason: 'not in this checkout; run Docs now again' });
      continue;
    }
    if (isApplied(dir, sha)) {
      result.skipped.push(sha);
      continue;
    }
    // A squashed or rebased pull request leaves no single commit that holds all of it.
    if (run(dir, 'rev-list', '--parents', '-n', '1', sha).split(' ').length !== 3) {
      result.failed.push({ sha, reason: 'not a two-parent merge commit' });
      continue;
    }
    try {
      run(dir, 'cherry-pick', '-x', '-m', '1', sha);
      result.applied.push(sha);
    } catch (error) {
      // Nothing to commit means the branch already holds the change.
      const empty = succeeds(dir, 'diff', '--quiet', 'HEAD');
      run(dir, 'cherry-pick', '--abort');
      if (empty) result.skipped.push(sha);
      else result.failed.push({ sha, reason: `does not apply: ${String(error.stderr).trim()}` });
    }
  }
  return result;
}

/** Whether no full release has a higher version than this tag. */
export function isNewest(dir, tag) {
  const tags = run(dir, 'tag', '--list', 'v*', '--sort=-v:refname').split('\n');
  return tags.find((name) => !name.includes('-')) === tag;
}

/**
 * @param {string} dir docs-live worktree
 * @param {string} tag released tag
 * @param {{ date: string, body: string }} release
 */
export function reset(dir, tag, { date, body }) {
  run(dir, 'reset', '--quiet', '--hard', tag);
  const file = join(dir, 'CHANGELOG.md');
  const before = readFileSync(file, 'utf8');
  const after = applyRelease(before, { version: versionOf(tag), date: date.slice(0, 10), body });
  if (after === before) return;
  writeFileSync(file, after);
  run(dir, 'commit', '--quiet', '-m', `Add ${tag} to the changelog`, 'CHANGELOG.md');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'pick') {
    const { applied, skipped, failed } = pick(process.cwd(), args);
    console.log(`applied ${applied.length}, already there ${skipped.length}, failed ${failed.length}`);
    for (const { sha, reason } of failed) console.error(`::error::${sha}: ${reason}`);
    if (failed.length) process.exitCode = 1;
  } else if (command === 'newest') {
    if (!isNewest(process.cwd(), args[0])) process.exitCode = 1;
  } else if (command === 'reset') {
    const { RELEASE_DATE, RELEASE_BODY = '' } = process.env;
    if (!args[0] || !RELEASE_DATE) throw new Error('a tag and RELEASE_DATE are required');
    reset(process.cwd(), args[0], { date: RELEASE_DATE, body: RELEASE_BODY });
  } else {
    throw new Error('usage: docs-live.mjs pick <sha...> | newest <tag> | reset <tag>');
  }
}
