// Adds one release to CHANGELOG.md. The "Changelog" workflow runs this when a GitHub release
// is published, so the file in the repository and the release history stay the same.
//
// The release notes are the source: GitHub writes them from the merged pull requests, grouped by
// the categories in .github/release.yml, and a maintainer can edit them before publishing.
// If CHANGELOG.md already has a section for the version (a draft written ahead of the release),
// its text is kept and only its date is filled in.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MARKER = '<!-- releases -->';

/** `v2.1.0` and `2.1.0` are the same version. */
export const versionOf = (tag) => tag.replace(/^v/, '');

/**
 * Release notes as a changelog body: headings sit one level under the version heading,
 * a heading that repeats the one before it is dropped, and blank lines are trimmed.
 * @param {string} body
 */
export function normalizeBody(body) {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let lastHeading = null;
  for (const line of lines) {
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const text = heading[2].trim();
      if (text === lastHeading) continue;
      lastHeading = text;
      out.push(`### ${text}`);
    } else {
      if (line.trim() !== '') lastHeading = null;
      out.push(line);
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const headingFor = (version) => new RegExp(`^## ${version.replace(/\./g, '\\.')}(?: - .*)?$`, 'm');

/**
 * Returns the changelog with the release added.
 * @param {string} changelog current file text
 * @param {{ version: string, date: string, body: string }} release
 */
export function applyRelease(changelog, { version, date, body }) {
  const existing = changelog.match(headingFor(version));
  if (existing) {
    return changelog.replace(existing[0], `## ${version} - ${date}`);
  }
  const entry = `## ${version} - ${date}\n\n${normalizeBody(body) || 'No notes were written for this release.'}\n`;
  const at = changelog.indexOf(MARKER);
  if (at === -1) throw new Error(`CHANGELOG.md has no ${MARKER} line to insert after`);
  // Newest version first: a patch on an older line goes below the newer releases.
  const older = [...changelog.matchAll(/^## (\d+\.\d+\.\d+)/gm)].find(
    (m) => m[1].localeCompare(version, 'en', { numeric: true }) < 0,
  );
  const newer = /^## \d/m.test(changelog.slice(at));
  const end = older ? older.index : newer ? changelog.length : at + MARKER.length;
  const head = changelog.slice(0, end).replace(/\n+$/, '');
  const rest = changelog.slice(end).replace(/^\n+/, '');
  return `${head}\n\n${entry}${rest ? `\n${rest}` : ''}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { RELEASE_TAG, RELEASE_DATE, RELEASE_BODY, CHANGELOG_FILE = 'CHANGELOG.md' } = process.env;
  if (!RELEASE_TAG || !RELEASE_DATE) throw new Error('RELEASE_TAG and RELEASE_DATE are required');
  const next = applyRelease(readFileSync(CHANGELOG_FILE, 'utf8'), {
    version: versionOf(RELEASE_TAG),
    date: RELEASE_DATE.slice(0, 10),
    body: RELEASE_BODY ?? '',
  });
  writeFileSync(CHANGELOG_FILE, next);
  console.log(`CHANGELOG.md updated for ${versionOf(RELEASE_TAG)}`);
}
