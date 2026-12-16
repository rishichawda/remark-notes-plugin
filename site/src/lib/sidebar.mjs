// Builds Starlight's `sidebar` option from the site map in src/data/nav.json.
//
// Starlight throws at build time for a `slug` entry with no page behind it (checked in
// its navigation source: "specified in the Starlight sidebar config does not exist"), and
// the site map names pages that later tasks add. So each item is kept only when its page
// exists, and a group with no page left is dropped. Content pages become `{ slug }`
// entries; custom pages under src/pages are not in the content collection, so they
// become `{ link }` entries (Starlight adds the site base to links itself).
//
// `exists(kind, slug)` answers for one kind, 'doc' or 'page'; the config passes a
// file-system check and the tests pass a stub.

import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function buildSidebar(nav, exists) {
  const groups = [];
  for (const { label, items } of nav) {
    const kept = [];
    for (const item of items) {
      if (exists('doc', item.slug)) kept.push({ slug: item.slug, label: item.label });
      else if (exists('page', item.slug)) kept.push({ link: `/${item.slug}/`, label: item.label });
    }
    if (kept.length > 0) groups.push({ label, items: kept });
  }
  return groups;
}

/**
 * File-system `exists` for a Starlight site rooted at `root` (the site folder).
 * A page counts when its file is there, or when its folder holds a dynamic route
 * (`[param].astro`), which generates sibling pages at build time.
 */
export function siteExists(root) {
  const docs = join(root, 'src/content/docs');
  const pages = join(root, 'src/pages');
  const has = (base, exts) => exts.some((ext) => existsSync(base + ext));
  const dynamicSibling = (dir) =>
    existsSync(dir) && readdirSync(dir).some((name) => /^\[[^\]]+\]\.astro$/.test(name));

  return (kind, slug) => {
    if (kind === 'doc') return has(join(docs, slug), ['.md', '.mdx']) || has(join(docs, slug, 'index'), ['.md', '.mdx']);
    return has(join(pages, slug), ['.astro']) || has(join(pages, slug, 'index'), ['.astro']) || slug.includes('/') && dynamicSibling(dirname(join(pages, slug)));
  };
}
