import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'
import remarkNotes, { remarkNotesSanitizeSchema } from '../index.js'
import type { RemarkNotesOptions } from '../index.js'

// Real pipeline: remark -> rehype -> sanitize (after the plugin) -> html.
// rehype-raw lets author-written raw HTML reach the sanitizer, as in a typical docs site.
async function render(markdown: string, options: RemarkNotesOptions = {}, schema?: typeof remarkNotesSanitizeSchema): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkNotes, options)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSanitize, schema)
    .use(rehypeStringify)
    .process(markdown)
  return String(file)
}

const NOTE = '> [!tip] Use **bold**\n> Body'

test('remark-notes: rehype-sanitize with its default schema loses the callout markup', async () => {
  const html = await render(NOTE, { injectStyles: false })

  assert.ok(!html.includes('<svg'), 'default schema strips the svg icon')
  assert.ok(!html.includes('<aside'), 'default schema strips the aside')
})

test('remark-notes: the exported schema keeps the whole callout through rehype-sanitize', async () => {
  const html = await render(NOTE, { injectStyles: false }, remarkNotesSanitizeSchema)

  assert.match(html, /<aside class="remark-note remark-note-tip" role="note" data-remark-note="tip">/)
  assert.ok(html.includes('data-remark-part="header"'))
  assert.ok(html.includes('data-remark-part="icon"'))
  assert.match(html, /<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">/)
  assert.equal([...html.matchAll(/<path d="[^"]+"><\/path>/g)].length, 2, 'both icon paths survive')
  assert.ok(html.includes('data-remark-part="title">Use <strong>bold</strong></span>'), 'inline markup in the title survives')
  assert.ok(html.includes('<p>Body</p>'))
})

test('remark-notes: the schema keeps classPrefix classes and the variant attribute', async () => {
  const html = await render(NOTE, { injectStyles: false, classPrefix: 'my-callout', variant: 'band' }, remarkNotesSanitizeSchema)

  assert.ok(html.includes('class="my-callout-remark-note my-callout-remark-note-tip"'))
  assert.ok(html.includes('class="my-callout-remark-note-header"'))
  assert.ok(html.includes('data-variant="band"'))
})

test('remark-notes: with injectStyles false no style element or CSS text reaches the output', async () => {
  const html = await render(NOTE, { injectStyles: false }, remarkNotesSanitizeSchema)

  assert.ok(!html.includes('<style'))
  assert.ok(!html.includes('@layer'))
})

test('remark-notes: with injectStyles true the schema removes the style element and leaves no CSS text', async () => {
  const html = await render(NOTE, {}, remarkNotesSanitizeSchema)

  assert.ok(!html.includes('<style'))
  assert.ok(!html.includes('@layer'), 'CSS must not leak into the page as visible text')
  assert.ok(html.includes('<aside'), 'the callout itself is kept')
})

test('remark-notes: the schema does not let author-written markup through', async () => {
  const html = await render(
    '<style>body{display:none}</style>\n\n<svg onload="x()"><path d="M0 0" onclick="y()"></path></svg>\n\n<aside role="button" class="evil" data-variant="evil" data-remark-note="evil">x</aside>\n\n<script>alert(1)</script>',
    { injectStyles: false },
    remarkNotesSanitizeSchema
  )

  assert.ok(!html.includes('display:none'), 'author style element and its text are removed')
  assert.ok(!html.includes('onload') && !html.includes('onclick'), 'event handlers are removed')
  assert.ok(!html.includes('alert(1)'), 'scripts are removed')
  assert.ok(!html.includes('role="button"'), 'only role="note" is allowed')
  assert.ok(!html.includes('class="evil"'), 'unrelated classes are removed')
  assert.ok(!html.includes('data-variant="evil"') && !html.includes('data-remark-note="evil"'), 'unknown data values are removed')
})
