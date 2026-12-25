import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import remarkNotes from '../index.js'

async function render(markdown: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkNotes, { injectStyles: false })
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(markdown)
  return String(file)
}

const TYPES = ['note', 'tip', 'important', 'warning', 'caution', 'quote', 'bonus']

// Expected icon geometry on a 24 grid; `mark` is empty for bonus.
const ICON_PATHS: Record<string, { body: string; mark: string }> = {
  note: { body: 'M7 2.5h7.5l5 5V19a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 19V5A2.5 2.5 0 0 1 7 2.5Z', mark: 'M14.5 2.5v3.5a1.5 1.5 0 0 0 1.5 1.5h3.5M8.5 12.5h7M8.5 16.5h4' },
  tip: { body: 'M9 17v-1.2c0-.8-.3-1.3-.9-1.9A6.2 6.2 0 0 1 6 9.5a6 6 0 0 1 12 0c0 1.9-.8 3.5-2.1 4.4-.6.5-.9 1.1-.9 1.9V17H9Z', mark: 'M9.5 20.5h5' },
  important: { body: 'M6 3.5h12A2.5 2.5 0 0 1 20.5 6v8a2.5 2.5 0 0 1-2.5 2.5h-5.5L8 21v-4.5H6A2.5 2.5 0 0 1 3.5 14V6A2.5 2.5 0 0 1 6 3.5Z', mark: 'M12 7.3v3.7M12 13.6h.01' },
  warning: { body: 'M12 3.5 21.2 19.5H2.8L12 3.5Z', mark: 'M12 9.8v3.6M12 16.4h.01' },
  caution: { body: 'M8.3 2.8h7.4l5.5 5.5v7.4l-5.5 5.5H8.3l-5.5-5.5V8.3Z', mark: 'M12 7.6v5M12 16.2h.01' },
  quote: { body: 'M3 13c0-3.4 1.9-5.8 5.3-6.6l.7 1.7c-1.8.6-2.7 1.7-2.8 3.3H9.4V17H3v-4ZM14 13c0-3.4 1.9-5.8 5.3-6.6l.7 1.7c-1.8.6-2.7 1.7-2.8 3.3H20.4V17H14v-4Z', mark: '' },
  bonus: { body: 'M12 3c.7 5.3 3.7 8.3 9 9-5.3.7-8.3 3.7-9 9-.7-5.3-3.7-8.3-9-9 5.3-.7 8.3-3.7 9-9Z', mark: '' }
}

test('remark-notes: warning is a canonical type', async () => {
  const html = await render('> [!warning]\n> Careful')

  assert.ok(html.includes('remark-note-warning'), 'container should carry the warning class')
  assert.match(html, /<span class="remark-note-title"[^>]*>Warning<\/span>/)
})

const ALIASES: Record<string, string> = {
  info: 'note',
  hint: 'tip',
  attention: 'warning',
  danger: 'warning',
  error: 'warning',
  cite: 'quote'
}

for (const [alias, canonical] of Object.entries(ALIASES)) {
  test(`remark-notes: [!${alias}] renders as ${canonical}`, async () => {
    const html = await render(`> [!${alias}]\n> Body`)

    assert.ok(html.includes(`remark-note-${canonical}`), `class should be the canonical ${canonical}`)
    assert.ok(!html.includes(`remark-note-${alias}`), 'class should not use the alias')
    assert.match(html, new RegExp(`<span class="remark-note-title"[^>]*>${canonical[0].toUpperCase() + canonical.slice(1)}</span>`), 'default title is the capitalized canonical name')
  })
}

test('remark-notes: aliases are case-insensitive', async () => {
  const html = await render('> [!ATTENTION]\n> Body')

  assert.ok(html.includes('remark-note-warning'))
  assert.ok((await render('> [!CAUTION]\n> Body')).includes('remark-note-caution'))
})

for (const sign of ['-', '+']) {
  test(`remark-notes: a fold sign (${sign}) after the marker leaves the blockquote untouched`, async () => {
    const html = await render(`> [!tip]${sign} Title\n> Body`)

    assert.ok(html.includes('<blockquote>'), 'should stay a plain blockquote')
    assert.ok(!html.includes('remark-note'), 'should not be transformed')
  })
}

for (const type of TYPES) {
  test(`remark-notes: ${type} icon uses the expected geometry on a 24 grid`, async () => {
    const html = await render(`> [!${type}]\n> Body`)
    const svg = html.match(/<svg[\s\S]*?<\/svg>/)?.[0] ?? ''
    const paths = [...svg.matchAll(/<path[^>]*? d="([^"]*)"/g)].map((m) => m[1])
    const expected = ICON_PATHS[type]

    assert.ok(svg.includes('viewBox="0 0 24 24"'), 'viewBox should be 0 0 24 24')
    assert.deepEqual(paths, expected.mark ? [expected.body, expected.mark] : [expected.body])
  })
}
