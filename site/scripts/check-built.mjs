import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function htmlFiles(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...htmlFiles(full));
    else if (entry.name.endsWith('.html')) found.push(full);
  }
  return found;
}

/** Every URL in a page's `href`, `src` and `srcset` attributes. Script and style bodies are not markup. */
function* urlsIn(html) {
  const markup = html.replace(/(<(script|style)\b[^>]*>)[\s\S]*?(<\/\2>)/gi, '$1$3');
  for (const [, name, double, single, bare] of markup.matchAll(/\s(href|src|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
    const attr = name.toLowerCase();
    const value = double ?? single ?? bare;
    if (attr !== 'srcset') yield [attr, value];
    // A data: URL holds commas of its own, so drop those before splitting the candidates.
    else for (const candidate of value.replace(/data:\S+/g, '').split(',')) yield [attr, candidate.trim().split(/\s+/)[0]];
  }
}

function underBase(value, base) {
  if (value === base) return true;
  if (!value.startsWith(base)) return false;
  return '/?#'.includes(value[base.length]);
}

/**
 * Check a built site for the failure modes the remark-notes plugin can hit in
 * Astro: a missing note element, a duplicated or `undefined` style block, and
 * root-absolute URLs that ignore the configured base path.
 *
 * @param {string} distDir Directory holding the built HTML.
 * @param {{ base: string, notePages: string[] }} rules `notePages` are paths
 *   relative to `distDir` that must contain a rendered note.
 * @returns {{ ok: boolean, failures: string[] }}
 */
export function checkBuilt(distDir, { base, notePages }) {
  const failures = [];
  const root = resolve(distDir);

  for (const file of htmlFiles(root)) {
    const name = relative(root, file);
    const html = readFileSync(file, 'utf8');

    if (/<style[^>]*>\s*undefined/.test(html)) {
      failures.push(`${name}: contains <style>undefined`);
    }

    const layers = html.match(/<style[^>]*>\s*@layer remark-notes/g) ?? [];
    if (layers.length > 1) {
      failures.push(`${name}: has ${layers.length} <style>@layer remark-notes blocks, expected at most 1`);
    }

    for (const [attr, value] of urlsIn(html)) {
      // A single leading slash is root-absolute; `//host` is protocol-relative.
      if (value.startsWith('/') && !value.startsWith('//') && !underBase(value, base)) {
        failures.push(`${name}: ${attr}="${value}" is root-absolute outside base ${base}`);
      }
    }
  }

  for (const page of notePages) {
    const file = join(root, page);
    if (!existsSync(file)) {
      failures.push(`${page}: note page was not built`);
    } else if (!readFileSync(file, 'utf8').includes('data-remark-note')) {
      failures.push(`${page}: no data-remark-note element rendered`);
    }
  }

  return { ok: failures.length === 0, failures };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const siteDir = resolve(fileURLToPath(import.meta.url), '../..');
  const { default: config } = await import(join(siteDir, 'astro.config.mjs'));
  const notePages = process.argv.length > 2 ? process.argv.slice(2) : ['index.html'];
  const { ok, failures } = checkBuilt(join(siteDir, 'dist'), { base: config.base, notePages });
  for (const failure of failures) console.error(failure);
  if (ok) console.log('check-built: ok');
  process.exit(ok ? 0 : 1);
}
