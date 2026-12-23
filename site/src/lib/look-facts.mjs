// Facts for a look page, read from the stylesheet the package ships for that look, so the
// page cannot disagree with the CSS. `tint` is the default look and lives in the core file.

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

// The color tokens a project may set (README, "Theming"). A stylesheet reads one through
// its private twin, `--_rn-<name>`, which the core file fills from the public token.
const PUBLIC_TOKENS = ['rule', 'text', 'on-rule', 'surface', 'ink'];

const MODES = [
  { pattern: /@media\s*\(forced-colors:\s*active\)/, label: 'Forced colors' },
  { pattern: /@media\s+print/, label: 'Print' },
  { pattern: /@media\s*\(prefers-reduced-transparency:\s*reduce\)/, label: 'Reduced transparency' },
  { pattern: /@media\s*\(max-width:\s*480px\)/, label: 'Narrow screens (480px and below)' },
];

/** The stylesheet source for a look: the core file for `tint`, `looks/<id>.css` otherwise. */
export function readLookCss(look) {
  // Resolved from the working folder (the site folder, for the build and for the tests):
  // the build bundles this file, so its own location is not a place to resolve from.
  const require = createRequire(join(process.cwd(), 'package.json'));
  const specifier = look === 'tint' ? 'remark-notes-plugin/styles.css' : `remark-notes-plugin/looks/${look}.css`;
  return readFileSync(require.resolve(specifier), 'utf8');
}

/**
 * Tokens for a look page, as two lists:
 *   reads  the public tokens this stylesheet paints with, in the README's order
 *   sets   the `--rn-*` tokens the stylesheet sets itself (mixes, icon stroke), sorted
 * `reads` counts a token only where the stylesheet paints with its private twin, not where
 * the core file defines it, so `tint` (the core file) lists only what the base look paints.
 * @param {string} css
 */
export function lookTokens(css) {
  const reads = PUBLIC_TOKENS.filter((name) => css.includes(`var(--_rn-${name}`)).map((name) => `--rn-${name}`);
  const sets = [...new Set([...css.matchAll(/(--rn-[a-z-]+)\s*:/g)].map((m) => m[1]))]
    .filter((name) => !name.startsWith('--rn-light-') && !name.startsWith('--rn-dark-'))
    .sort();
  return { reads, sets };
}

/**
 * Display names of the modes a stylesheet adapts to, with light and dark first: every
 * look follows the core color tokens, so it is always listed.
 * @param {string} css
 */
export function lookModes(css) {
  return ['Light and dark', ...MODES.filter(({ pattern }) => pattern.test(css)).map(({ label }) => label)];
}
