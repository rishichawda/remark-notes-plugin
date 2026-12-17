import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import remarkNotes from '../index.js'
import type { RemarkNotesOptions } from '../index.js'

async function render(markdown: string, options: RemarkNotesOptions = {}): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkNotes, { injectStyles: false, ...options })
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(markdown)
  return String(file)
}

const pathsOf = (html: string) => [...html.matchAll(/<path d="([^"]*)"/g)].map((m) => m[1])

test('remark-notes: icons false removes the icon and keeps the title', async () => {
  const html = await render('> [!tip] Pro tip\n> Body', { icons: false })

  assert.ok(!html.includes('<svg'))
  assert.ok(!html.includes('data-remark-part="icon"'))
  assert.ok(html.includes('data-remark-part="title">Pro tip</span>'))
})

test('remark-notes: a custom icon replaces the outline and the glyph of that type', async () => {
  const html = await render('> [!tip]\n> Body', { icons: { tip: { body: 'M1 1h4v4H1Z', mark: 'M2 2l2 2' } } })

  assert.deepEqual(pathsOf(html), ['M1 1h4v4H1Z', 'M2 2l2 2'])
})

test('remark-notes: a custom icon without a mark renders only the outline', async () => {
  const html = await render('> [!tip]\n> Body', { icons: { tip: { body: 'M1 1h4v4H1Z' } } })

  assert.deepEqual(pathsOf(html), ['M1 1h4v4H1Z'])
})

test('remark-notes: types missing from the icons option keep their built-in icon', async () => {
  const html = await render('> [!note]\n> Body', { icons: { tip: { body: 'M1 1h4v4H1Z' } } })

  assert.ok(pathsOf(html)[0].startsWith('M7 2.5h7.5'), 'note keeps its built-in outline')
})

test('remark-notes: an alias uses the custom icon of its canonical type', async () => {
  const html = await render('> [!hint]\n> Body', { icons: { tip: { body: 'M1 1h4v4H1Z' } } })

  assert.deepEqual(pathsOf(html), ['M1 1h4v4H1Z'])
})

test('remark-notes: custom icons keep the svg accessible attributes', async () => {
  const html = await render('> [!tip]\n> Body', { icons: { tip: { body: 'M1 1h4v4H1Z' } } })

  assert.match(html, /<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">/)
})
