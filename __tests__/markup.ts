import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeParse from 'rehype-parse'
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

// Parse the output and return the first element with the given tag name.
function firstElement(html: string, tagName: string): any {
  const find = (node: any): any => {
    if (node.type === 'element' && node.tagName === tagName) return node
    for (const child of node.children ?? []) {
      const found = find(child)
      if (found) return found
    }
  }
  return find(unified().use(rehypeParse, { fragment: true }).parse(html))
}

test('remark-notes: the note is an aside with role="note"', async () => {
  const html = await render('> [!tip]\n> Body')
  const aside = firstElement(html, 'aside')

  assert.ok(aside, 'output should contain an <aside>')
  assert.equal(aside.properties.role, 'note')
  assert.deepEqual(aside.properties.className, ['remark-note', 'remark-note-tip'])
  assert.ok(!html.includes('<blockquote'), 'output should not contain a <blockquote>')
})

test('remark-notes: the aside carries the canonical type in data-remark-note', async () => {
  const html = await render('> [!danger]\n> Body')

  assert.equal(firstElement(html, 'aside').properties.dataRemarkNote, 'warning')
})

test('remark-notes: header, icon, title and content are marked with data-remark-part', async () => {
  const html = await render('> [!note]\n> Body')
  const parts = [...html.matchAll(/data-remark-part="([a-z]+)"/g)].map((m) => m[1])

  assert.deepEqual(parts, ['header', 'icon', 'title', 'content'])
})

test('remark-notes: data attributes do not change with classPrefix', async () => {
  const html = await render('> [!tip]\n> Body', { classPrefix: 'my' })
  const aside = firstElement(html, 'aside')

  assert.deepEqual(aside.properties.className, ['my-remark-note', 'my-remark-note-tip'])
  assert.equal(aside.properties.dataRemarkNote, 'tip')
  assert.ok(html.includes('data-remark-part="header"'))
})

test('remark-notes: data-variant appears only when the variant option is set', async () => {
  const without = await render('> [!tip]\n> Body')
  const withVariant = await render('> [!tip]\n> Body', { variant: 'band' })

  assert.ok(!without.includes('data-variant'))
  assert.equal(firstElement(withVariant, 'aside').properties.dataVariant, 'band')
})

test('remark-notes: every mdast node the plugin writes has a children array, so tree walkers that read children.length do not crash', () => {
  const processor = unified().use(remarkParse).use(remarkNotes, { injectStyles: false })
  const tree: any = processor.runSync(processor.parse('> [!tip] Pro tip\n> Body'))

  const missing: string[] = []
  const walk = (node: any, path: string) => {
    if (node.type === 'paragraph' && !Array.isArray(node.children)) {
      missing.push(`${path} (${node.data?.hName ?? 'paragraph'})`)
    }
    for (const [i, child] of (node.children ?? []).entries()) walk(child, `${path}/${child.type}[${i}]`)
  }
  walk(tree, 'root')

  assert.deepEqual(missing, [], 'paragraph nodes without children')
})

test('remark-notes: a note with no body has no content element', async () => {
  for (const markdown of ['> [!note]', '> [!tip] Only a title']) {
    assert.ok(!(await render(markdown)).includes('data-remark-part="content"'), markdown)
  }
  const referenced = await render('> [!note]\n>\n> [d]: https://example.com\n\n[link][d]')
  assert.ok(!referenced.includes('data-remark-part="content"'))
  assert.ok(referenced.includes('href="https://example.com"'), 'a definition inside the note still resolves')
})

test('remark-notes: a later plugin that rewrites text leaves the injected stylesheet alone', async () => {
  // What typographic plugins such as remark-smartypants do to every text node
  const dashes = () => (tree: any) => {
    const walk = (node: any) => {
      if (node.type === 'text') node.value = node.value.replaceAll('--', '\u2014')
      for (const child of node.children ?? []) walk(child)
    }
    walk(tree)
  }
  const file = await unified().use(remarkParse).use(remarkNotes).use(dashes).use(remarkRehype).use(rehypeStringify)
    .process('> [!tip]\n> a -- b')
  const html = String(file)

  assert.match(html, /^<style>[^<]*--rn-light-rule:/)
  assert.ok(!/<style>[^<]*\u2014/.test(html), 'the stylesheet lost its custom properties')
  assert.ok(html.includes('a \u2014 b'), 'the note text is still rewritten')
})
