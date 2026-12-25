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

function titleOf(html: string): string {
  return html.match(/<span class="remark-note-title"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? ''
}

function contentOf(html: string): string {
  return html.match(/<div class="remark-note-content"[^>]*>([\s\S]*?)<\/div>\s*<\/aside>/)?.[1].trim() ?? ''
}

test('remark-notes: text after the marker is the title', async () => {
  const html = await render('> [!tip] Pro tip\n> Body text')

  assert.equal(titleOf(html), 'Pro tip')
  assert.equal(contentOf(html), '<p>Body text</p>')
})

test('remark-notes: an alias marker accepts a title and keeps the canonical class', async () => {
  const html = await render('> [!danger] Mind the gap\n> Body')

  assert.ok(html.includes('remark-note-warning'))
  assert.equal(titleOf(html), 'Mind the gap')
})

test('remark-notes: a marker alone gets the default title', async () => {
  const html = await render('> [!tip]\n> Body')

  assert.equal(titleOf(html), 'Tip')
  assert.equal(contentOf(html), '<p>Body</p>')
})

test('remark-notes: a marker with two trailing spaces gets the default title and no stray break', async () => {
  const html = await render('> [!note]  \n> Body')

  assert.equal(titleOf(html), 'Note')
  assert.equal(contentOf(html), '<p>Body</p>')
})

test('remark-notes: only the first line is the title, the continuation line is body', async () => {
  const html = await render('> [!note] Heads up\n> second line')

  assert.equal(titleOf(html), 'Heads up')
  assert.equal(contentOf(html), '<p>second line</p>')
})

test('remark-notes: a title followed by a hard break leaves no stray break in the body', async () => {
  const html = await render('> [!tip] Title  \n> Body')

  assert.equal(titleOf(html), 'Title')
  assert.equal(contentOf(html), '<p>Body</p>')
})

test('remark-notes: a title on its own paragraph leaves later paragraphs as body', async () => {
  const html = await render('> [!tip] Title\n>\n> Para two')

  assert.equal(titleOf(html), 'Title')
  assert.equal(contentOf(html), '<p>Para two</p>')
})

test('remark-notes: a title may contain inline markdown', async () => {
  const html = await render('> [!tip] Use **bold** and `code`\n> Body')

  assert.equal(titleOf(html), 'Use <strong>bold</strong> and <code>code</code>')
  assert.equal(contentOf(html), '<p>Body</p>')
})

test('remark-notes: a title that ends before inline markup on the next line keeps that markup in the body', async () => {
  const html = await render('> [!tip] Title\n> *emphasised* body')

  assert.equal(titleOf(html), 'Title')
  assert.equal(contentOf(html), '<p><em>emphasised</em> body</p>')
})

test('remark-notes: a whitespace-only title falls back to the default title', async () => {
  const html = await render('> [!tip] \t \n> Body')

  assert.equal(titleOf(html), 'Tip')
  assert.equal(contentOf(html), '<p>Body</p>')
})

test('remark-notes: a marker in the middle of a paragraph is not a callout', async () => {
  const html = await render('> Some text [!tip] not a title\n> Body')

  assert.ok(html.includes('<blockquote>'))
  assert.ok(!html.includes('remark-note'))
})

test('remark-notes: the titles option sets the default title per canonical type', async () => {
  const html = await render('> [!tip]\n> Body', { titles: { tip: 'Astuce' } })

  assert.equal(titleOf(html), 'Astuce')
})

test('remark-notes: the titles option applies to aliases of that type', async () => {
  const html = await render('> [!hint]\n> Body', { titles: { tip: 'Astuce' } })

  assert.equal(titleOf(html), 'Astuce')
})

test('remark-notes: an inline title overrides the titles option', async () => {
  const html = await render('> [!tip] Mine\n> Body', { titles: { tip: 'Astuce' } })

  assert.equal(titleOf(html), 'Mine')
})

test('remark-notes: types missing from the titles option keep the type name', async () => {
  const html = await render('> [!note]\n> Body', { titles: { tip: 'Astuce' } })

  assert.equal(titleOf(html), 'Note')
})

test('remark-notes: default titles are capitalized, given titles are not changed', async () => {
  const cases: [string, string, RemarkNotesOptions?][] = [
    ['[!note]', 'Note'], ['[!tip]', 'Tip'], ['[!important]', 'Important'],
    ['[!warning]', 'Warning'], ['[!quote]', 'Quote'], ['[!bonus]', 'Bonus'],
    ['[!CAUTION]', 'Caution'], ['[!DANGER]', 'Warning'], ['[!Hint]', 'Tip'],
    ['[!tip]', 'Tip', { titles: { tip: '' } }],
    ['[!tip]', 'astuce', { titles: { tip: 'astuce' } }],
    ['[!note] iOS', 'iOS'],
  ]
  for (const [marker, expected, options] of cases) {
    assert.equal(titleOf(await render(`> ${marker}\n> Body`, options)), expected, marker)
  }
})
