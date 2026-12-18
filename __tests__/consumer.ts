/**
 * Test the package the way a user receives it: `npm pack` the built tree, install the tarball
 * into an empty project, and use every documented entry point from there. This is the only
 * test that exercises the `exports` map, the published file list and the .d.ts files together,
 * so it is the one that catches a toolchain upgrade (TypeScript, PostCSS) that breaks consumers.
 * Needs network access for `npm install`. Run `yarn build` first.
 */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const run = (command: string, args: string[], cwd: string) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

const sample = '> [!tip]\n> Packed and installed.\n'
let work: string
let app: string

before(() => {
  work = mkdtempSync(join(tmpdir(), 'remark-notes-consumer-'))
  app = join(work, 'app')
  mkdirSync(app)
  // The tarball name is the last line npm prints; `--json` has a different shape across npm versions.
  const filename = run('npm', ['pack', '--pack-destination', work], root).trim().split('\n').pop() as string
  writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'consumer', private: true, type: 'module' }))
  run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', join(work, filename), 'unified', 'remark-parse', 'remark-rehype', 'rehype-stringify'], app)
})

after(() => rmSync(work, { recursive: true, force: true }))

test('consumer: the root entry works from ESM and renders a note', () => {
  writeFileSync(join(app, 'esm.mjs'), `
    import { unified } from 'unified'
    import remarkParse from 'remark-parse'
    import remarkRehype from 'remark-rehype'
    import rehypeStringify from 'rehype-stringify'
    import remarkNotes, { remarkNotesSanitizeSchema } from 'remark-notes-plugin'
    const file = await unified().use(remarkParse).use(remarkNotes).use(remarkRehype).use(rehypeStringify).process(${JSON.stringify(sample)})
    if (!String(file).includes('<aside')) throw new Error('no <aside> in ' + file)
    if (typeof remarkNotesSanitizeSchema !== 'object') throw new Error('missing sanitize schema')
  `)
  run('node', ['esm.mjs'], app)
})

test('consumer: the root entry works from CommonJS', () => {
  writeFileSync(join(app, 'cjs.cjs'), `
    const plugin = require('remark-notes-plugin')
    if (typeof plugin.default !== 'function') throw new Error('no default export function')
  `)
  run('node', ['cjs.cjs'], app)
})

test('consumer: the browser entry exports the plugin and the schema', () => {
  writeFileSync(join(app, 'browser.mjs'), `
    import plugin, { remarkNotesSanitizeSchema } from 'remark-notes-plugin/browser'
    if (typeof plugin !== 'function' || typeof remarkNotesSanitizeSchema !== 'object') throw new Error('browser entry incomplete')
  `)
  run('node', ['browser.mjs'], app)
})

test('consumer: styles.css and every look resolve to a non-empty file', () => {
  const resolve = createRequire(join(app, 'package.json')).resolve
  const looks = readdirSync(join(root, 'looks')).filter((file) => file.endsWith('.css'))
  assert.ok(looks.length > 0, 'no looks found in the repository')
  for (const specifier of ['remark-notes-plugin/styles.css', ...looks.map((file) => `remark-notes-plugin/looks/${file}`)]) {
    assert.ok(statSync(resolve(specifier)).size > 0, `${specifier} is empty`)
  }
})

test('consumer: the published type declarations type-check, and wrong options are rejected', () => {
  writeFileSync(join(app, 'types.ts'), `
    import { unified } from 'unified'
    import remarkNotes, { type RemarkNotesOptions, type NoteVariant } from 'remark-notes-plugin'
    import browserNotes from 'remark-notes-plugin/browser'
    const variant: NoteVariant = 'band'
    const options: RemarkNotesOptions = { classPrefix: 'my', injectStyles: false, variant }
    unified().use(remarkNotes, options).use(browserNotes)
    // @ts-expect-error not a look
    const wrong: NoteVariant = 'not-a-look'
    export { wrong }
  `)
  writeFileSync(join(app, 'tsconfig.json'), JSON.stringify({
    compilerOptions: { module: 'nodenext', moduleResolution: 'nodenext', target: 'es2022', strict: true, noEmit: true, skipLibCheck: true, types: [] },
    files: ['types.ts']
  }))
  run('node', [join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', 'tsconfig.json'], app)
})
