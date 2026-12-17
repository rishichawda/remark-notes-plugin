import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSidebar } from '../src/lib/sidebar.mjs';

const nav = JSON.parse(readFileSync(new URL('../src/data/nav.json', import.meta.url), 'utf8'));

test('nav: every group has a label and items with slug and label, no duplicate slugs', () => {
  assert.ok(Array.isArray(nav) && nav.length > 0);
  const seen = new Set();
  for (const group of nav) {
    assert.equal(typeof group.label, 'string');
    assert.ok(group.label.trim(), 'group label is not empty');
    assert.ok(Array.isArray(group.items) && group.items.length > 0, `${group.label} has items`);
    for (const item of group.items) {
      assert.equal(typeof item.slug, 'string');
      assert.equal(typeof item.label, 'string');
      assert.ok(item.slug.trim() && item.label.trim(), 'slug and label are not empty');
      assert.ok(!item.slug.startsWith('/') && !item.slug.endsWith('/'), `${item.slug}: no leading or trailing slash`);
      assert.ok(!seen.has(item.slug), `duplicate slug ${item.slug}`);
      seen.add(item.slug);
    }
  }
});

test('nav: the groups are the site map, in order', () => {
  assert.deepEqual(
    nav.map((g) => g.label),
    ['Start', 'Frameworks', 'Guides', 'Notes', 'Looks', 'Reference'],
  );
});

test('nav: Looks lists the ten looks and no overview page', () => {
  const looks = nav.find((g) => g.label === 'Looks').items.map((i) => i.slug);
  assert.ok(!looks.includes('looks'), 'the overview is the tint page, so it is not listed');
  assert.equal(looks.length, 10);
  assert.equal(looks[0], 'looks/tint');
});

const data = [
  {
    label: 'Start',
    items: [
      { slug: 'start/install', label: 'Install' },
      { slug: 'start/missing', label: 'Missing' },
    ],
  },
  { label: 'Empty', items: [{ slug: 'nope', label: 'Nope' }] },
  {
    label: 'Looks',
    items: [
      { slug: 'looks', label: 'Gallery' },
      { slug: 'looks/glass', label: 'Glass' },
    ],
  },
];

test('sidebar: a doc that exists becomes a slug entry, a missing one is dropped', () => {
  const sidebar = buildSidebar(data, (kind, slug) => kind === 'doc' && slug === 'start/install');
  assert.deepEqual(sidebar[0], { label: 'Start', items: [{ slug: 'start/install', label: 'Install' }] });
});

test('sidebar: a group with no existing item is dropped', () => {
  const sidebar = buildSidebar(data, (kind, slug) => kind === 'doc' && slug === 'start/install');
  assert.deepEqual(
    sidebar.map((g) => g.label),
    ['Start'],
  );
});

test('sidebar: a custom page becomes a link entry with a leading slash and no base', () => {
  const sidebar = buildSidebar(data, (kind, slug) => kind === 'page' && slug.startsWith('looks'));
  assert.deepEqual(sidebar, [
    {
      label: 'Looks',
      items: [
        { link: '/looks/', label: 'Gallery' },
        { link: '/looks/glass/', label: 'Glass' },
      ],
    },
  ]);
});

test('sidebar: a doc wins over a page with the same slug', () => {
  const sidebar = buildSidebar([{ label: 'A', items: [{ slug: 'x', label: 'X' }] }], () => true);
  assert.deepEqual(sidebar[0].items, [{ slug: 'x', label: 'X' }]);
});

test('sidebar: nothing exists, nothing is emitted', () => {
  assert.deepEqual(buildSidebar(data, () => false), []);
});
