import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeRaw from 'rehype-raw'
import rehypeStringify from 'rehype-stringify'
import rehypeSanitize from 'rehype-sanitize'
import remarkMdx from 'remark-mdx'
import { compile } from '@mdx-js/mdx'
import remarkNotes, { createRemarkNotesSanitizeSchema } from '../index.js'
import type { RemarkNotesOptions } from '../index.js'
import { takeControls, rendersSomething } from '../lib/title.js'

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

test('folding: a footnote in a foldable title is taken out of the title, not dropped', () => {
  const ref = { type: 'footnoteReference', identifier: '1' }
  const { title, footnotes } = takeControls([{ type: 'text', value: 'T' }, ref] as never)

  assert.deepEqual(title, [{ type: 'text', value: 'T' }])
  assert.deepEqual(footnotes, [ref])
})

test('folding: raw and MDX controls in a foldable title are flattened', async () => {
  const html = await render('> [!tip]- <button>Go</button> <input> <label>Name</label>\n> Body')
  const summary = html.slice(html.indexOf('<summary'), html.indexOf('</summary>'))
  assert.ok(!/<(button|input|label)\b/.test(summary), summary)
  assert.ok(summary.includes('Go') && summary.includes('Name'))

  const jsx = { type: 'mdxJsxTextElement', name: 'a', attributes: [], children: [{ type: 'text', value: 'docs' }] }
  assert.deepEqual(takeControls([jsx as never]).title, [{ type: 'text', value: 'docs' }])
})

test('folding: a body that renders nothing gives no details', async () => {
  for (const body of ['[d]: https://example.com', '<!-- hidden -->']) {
    const html = await render(`> [!tip]- T\n>\n> ${body}`)
    assert.ok(!html.includes('<details'), body)
  }
  for (const node of [{ type: 'footnoteDefinition' }, { type: 'mdxFlowExpression', value: '/* hidden */' }]) {
    assert.ok(!rendersSomething(node as never), node.type)
  }
})

// Which elements MDX hands to the site's component map: `_components.x` in the compiled code
async function mdxMapped(markdown: string, options: RemarkNotesOptions = {}) {
  const code = String(await compile(markdown, { jsx: true, remarkPlugins: [[remarkNotes, { injectStyles: false, icons: false, ...options }]] }))
  return { code, mapped: new Set([...code.matchAll(/<_components\.(\w+)/g)].map((match) => match[1])) }
}

test('folding: in MDX the fold elements stay native, so a theme cannot replace them', async () => {
  const { code, mapped } = await mdxMapped('> [!tip]- Title\n> Body')

  assert.ok(!mapped.has('details') && !mapped.has('summary'), [...mapped].join())
  assert.match(code, /<details>\s*<summary className="remark-note-header" data-remark-part="header">/)
  assert.ok(mapped.has('aside') && mapped.has('p'), 'the rest of the note still goes through the map')
})

test('folding: in MDX, + is open, notes nest, and classPrefix and variant apply', async () => {
  const { code } = await mdxMapped('> [!note]+ Outer\n> Text\n>\n> > [!tip]- Inner\n> > Body', { classPrefix: 'docs', variant: 'band' })

  assert.equal(count(code, '<details'), 2)
  assert.equal(count(code, '<details open>'), 1)
  assert.equal(count(code, '<summary className="docs-remark-note-header"'), 2)
  assert.equal(count(code, 'data-variant="band"'), 2)
})

test('folding: MDX is recognized when its plugin is added after this one', async () => {
  const processor = unified().use(remarkParse).use(remarkNotes, { injectStyles: false, icons: false }).use(remarkMdx)
  const tree = await processor.run(processor.parse('> [!tip]- Title\n> Body'))
  assert.ok(JSON.stringify(tree).includes('"mdxJsxFlowElement"'))
})
