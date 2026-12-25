import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import rehypeSanitize from 'rehype-sanitize'
import remarkNotes, { createRemarkNotesSanitizeSchema, remarkNotesSanitizeSchema } from '../index.js'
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

const typesOf = (html: string) => [...html.matchAll(/data-remark-note="([^"]+)"/g)].map((m) => m[1])
const titleOf = (html: string) => html.match(/data-remark-part="title">([^<]*)</)?.[1]
const paths = (html: string) => [...html.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1])
const success = { types: { success: { aliases: ['done'] } } }

test('custom types: a declared marker becomes a note', async () => {
  const html = await render('> [!success]\n> Body', success)
  assert.deepEqual(typesOf(html), ['success'])
  assert.ok(html.includes('class="remark-note remark-note-success"'))
  assert.equal(titleOf(html), 'Success')
})

test('custom types: names and aliases are case-insensitive and written lowercase', async () => {
  assert.deepEqual(typesOf(await render('> [!DONE]\n> x', success)), ['success'])
  const html = await render('> [!SUCCESS]\n> x', { types: { Success: {} } })
  assert.deepEqual(typesOf(html), ['success'])
  assert.equal(titleOf(html), 'Success')
})

test('custom types: inline title, then the type title, then the capitalized name', async () => {
  const yes = { types: { success: { title: 'Yes' } } }
  assert.equal(titleOf(await render('> [!success] Own\n> x', yes)), 'Own')
  assert.equal(titleOf(await render('> [!success]\n> x', yes)), 'Yes')
  assert.equal(titleOf(await render('> [!success]\n> x', { types: { success: { title: '' } } })), 'Success')
})

test('custom types: icon defaults to the note icon, can be given, and icons false removes it', async () => {
  const note = paths(await render('> [!note]\n> x'))
  assert.deepEqual(paths(await render('> [!success]\n> x', success)), note)
  const given = { types: { success: { icon: { body: 'M1 1h2' } } } }
  assert.deepEqual(paths(await render('> [!success]\n> x', given)), ['M1 1h2'])
  assert.ok(!(await render('> [!success]\n> x', { ...given, icons: false })).includes('<svg'))
})

test('custom types: collisions and unusable names throw at setup', () => {
  const bad: [NonNullable<RemarkNotesOptions['types']>, RegExp][] = [
    [{ tip: {} }, /tip/],
    [{ hint: {} }, /hint/],
    [{ 'my-type': {} }, /my-type/],
    [{ ok: { aliases: ['note'] } }, /note/],
    [{ a: { aliases: ['x'] }, b: { aliases: ['x'] } }, /x/],
    [{ a: {}, A: {} }, /a/i],
  ]
  for (const [types, message] of bad) {
    assert.throws(() => unified().use(remarkParse).use(remarkNotes, { types }).freeze(), message, JSON.stringify(types))
  }
})

test('custom types: an undeclared marker stays a blockquote', async () => {
  for (const marker of ['success', 'constructor', '__proto__']) {
    assert.match(await render(`> [!${marker}]\n> x`), /^<blockquote>/, marker)
    assert.match(await render(`> [!${marker}]\n> x`, { types: { other: {} } }), /^<blockquote>/, marker)
  }
})

test('custom types: nesting with a built-in type keeps both', async () => {
  assert.deepEqual(typesOf(await render('> [!tip]\n> > [!success]\n> > x', success)), ['tip', 'success'])
  assert.deepEqual(typesOf(await render('> [!success]\n> > [!tip]\n> > x', success)), ['success', 'tip'])
})

async function sanitized(markdown: string, schema: typeof remarkNotesSanitizeSchema): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkNotes, { ...success, injectStyles: false, classPrefix: 'p' })
    .use(remarkRehype)
    .use(rehypeSanitize, schema)
    .use(rehypeStringify)
    .process(markdown)
  return String(file)
}

test('custom types: the schema built from them keeps the type through rehype-sanitize', async () => {
  const html = await sanitized('> [!success]\n> x', createRemarkNotesSanitizeSchema(success))
  assert.ok(html.includes('data-remark-note="success"'))
  assert.ok(html.includes('class="p-remark-note p-remark-note-success"'))
  assert.ok(!(await sanitized('> [!success]\n> x', remarkNotesSanitizeSchema)).includes('data-remark-note="success"'))
})

test('custom types: part names and wrong shapes throw with the plugin name', () => {
  const bad: unknown[] = [
    { header: {} }, { icon: {} }, { title: {} }, { content: {} }, { ok: { aliases: ['title'] } },
    { ok: { aliases: 'done' } }, { a: null }, { a: true },
  ]
  for (const types of bad) {
    assert.throws(
      () => unified().use(remarkParse).use(remarkNotes, { types: types as RemarkNotesOptions['types'] }).freeze(),
      /remark-notes:/,
      JSON.stringify(types)
    )
  }
})

test('custom types: caution is built in, so declaring it throws', () => {
  assert.throws(() => remarkNotes({ types: { caution: {} } }), /already taken/)
})
