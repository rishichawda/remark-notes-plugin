import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isBuiltin } from 'node:module'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import remarkNotes from '../index.js'
import remarkNotesBrowser from '../browser.js'
import { NOTE_VARIANTS } from '../lib/types/options.js'
import type { RemarkNotesOptions } from '../index.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const fixturesDir = join(root, '__tests__', '__fixtures__')

async function render(plugin: typeof remarkNotes, markdown: string, options?: RemarkNotesOptions): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(plugin, options)
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(markdown)
  return String(file)
}

const fixtureInputs = readdirSync(fixturesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => ({
    name: entry.name,
    markdown: readFileSync(join(fixturesDir, entry.name, 'input.md'), 'utf8'),
  }))

test('browser entry: renders the same markup as the root entry with injectStyles false', async () => {
  assert.equal(fixtureInputs.length, 7, 'expected seven fixture inputs')

  for (const { name, markdown } of fixtureInputs) {
    for (const variant of [undefined, ...NOTE_VARIANTS]) {
      const options: RemarkNotesOptions = { injectStyles: false, ...(variant ? { variant } : {}) }
      const expected = await render(remarkNotes, markdown, options)
      const actual = await render(remarkNotesBrowser, markdown, variant ? { variant } : undefined)
      assert.equal(actual, expected, `fixture ${name}, variant ${variant ?? 'none'}`)
    }
  }
})

test('browser entry: never injects a style element, even with injectStyles true', async () => {
  for (const { name, markdown } of fixtureInputs) {
    const html = await render(remarkNotesBrowser, markdown, { injectStyles: true })
    assert.ok(!html.includes('<style'), `fixture ${name} should not contain a <style> element`)
  }
})

test('browser entry: its import graph has no node builtins', () => {
  const seen = new Set<string>()
  const specifiers: string[] = []

  const walk = (file: string): void => {
    if (seen.has(file)) return
    seen.add(file)
    const source = readFileSync(file, 'utf8')
    for (const match of source.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const specifier = match[1] ?? match[2] ?? match[3]
      specifiers.push(specifier)
      if (specifier.startsWith('.')) walk(resolve(dirname(file), specifier))
    }
  }

  walk(join(root, 'dist', 'browser.js'))

  assert.ok(seen.size > 1, 'the walk should follow relative imports')
  for (const specifier of specifiers) {
    assert.ok(
      !isBuiltin(specifier),
      `dist/browser.js import graph imports node builtin "${specifier}"`
    )
  }
})

test('package exports: ./browser points at built files that exist', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const entry = pkg.exports?.['./browser']

  assert.ok(entry, 'package.json exports should declare ./browser')
  for (const key of ['types', 'import', 'default']) {
    assert.equal(typeof entry[key], 'string', `./browser should declare "${key}"`)
    assert.ok(existsSync(join(root, entry[key])), `${entry[key]} should exist after a build`)
  }
})
