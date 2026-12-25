import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeRaw from 'rehype-raw'
import rehypeStringify from 'rehype-stringify'
import rehypeSanitize from 'rehype-sanitize'
import remarkNotes, { createRemarkNotesSanitizeSchema } from '../index.js'
import type { RemarkNotesOptions } from '../index.js'

async function render(markdown: string, options: RemarkNotesOptions = {}, sanitize = false): Promise<string> {
  const processor = unified()
    .use(remarkParse)
    .use(remarkNotes, { injectStyles: false, icons: false, ...options })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
  if (sanitize) processor.use(rehypeSanitize, createRemarkNotesSanitizeSchema({ types: options.types }))
  return String(await processor.use(rehypeStringify).process(markdown))
}

const count = (html: string, needle: string) => html.split(needle).length - 1

test('folding: - renders a closed details whose summary is the header', async () => {
  const html = await render('> [!tip]-\n> Body')

  assert.match(html, /^<aside[^>]*role="note"[^>]*><details><summary class="remark-note-header" data-remark-part="header">/)
  assert.match(html, /<\/summary><div class="remark-note-content" data-remark-part="content"><p>Body<\/p><\/div><\/details><\/aside>$/)
})

test('folding: + renders an open details, and a title may follow', async () => {
  const html = await render('> [!tip]+ Read this\n> Body')

  assert.ok(html.includes('<details open>'))
  assert.ok(html.includes('>Read this</span></summary>'))
})

test('folding: a note without a sign has no details', async () => {
  const html = await render('> [!tip]\n> Body')

  assert.ok(!html.includes('<details'))
  assert.match(html, /<div class="remark-note-header" data-remark-part="header">/)
})

test('folding: a sign with no body renders without details', async () => {
  for (const markdown of ['> [!tip]-', '> [!tip]- Only a title', '> [!tip]+']) {
    const html = await render(markdown)
    assert.ok(html.includes('data-remark-note="tip"'), markdown)
    assert.ok(!/<details|<summary/.test(html), markdown)
  }
})

test('folding: a link in a foldable title renders as its text', async () => {
  for (const title of ['see [docs](https://example.com)', 'see **[docs](https://example.com)**', 'see [docs][d]', 'see <a href="x">docs</a>']) {
    const html = await render(`> [!tip]- ${title}\n> Body\n\n[d]: https://example.com`)
    const summary = html.slice(html.indexOf('<summary'), html.indexOf('</summary>'))
    assert.ok(!summary.includes('<a'), title)
    assert.ok(summary.includes('docs'), title)
  }
  assert.ok((await render('> [!tip] [docs](x)\n> Body')).includes('<a href="x">docs</a>'), 'unfolded titles keep links')
})

test('folding: a doubled sign stays a blockquote, a spaced sign is a title', async () => {
  for (const marker of ['[!tip]--', '[!tip]-+', '[!tip]++']) {
    assert.ok((await render(`> ${marker}\n> Body`)).includes('<blockquote>'), marker)
  }
  const html = await render('> [!tip] -5 degrees\n> Body')
  assert.ok(!html.includes('<details'))
  assert.ok(html.includes('>-5 degrees</span>'))
})

test('folding: notes nest inside a folding note and inside a list', async () => {
  const html = await render('- > [!note]- Outer\n  > Text\n  >\n  > > [!tip]+ Inner\n  > > Body')

  assert.equal(count(html, '<details'), 2)
  assert.equal(count(html, '<summary'), 2)
})

test('folding: the sanitize schema keeps details, summary and open, with classPrefix and custom types', async () => {
  const options = { classPrefix: 'docs', types: { done: {} } }
  const html = await render('> [!done]+\n> Body', options, true)

  assert.ok(html.includes('<details open>'))
  assert.ok(html.includes('<summary class="docs-remark-note-header" data-remark-part="header">'))
  assert.ok(html.includes('data-remark-note="done"'))
})
