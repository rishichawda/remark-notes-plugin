/**
 * Test the stylesheets that `yarn build:css` writes to dist/.
 *
 * Consumers import `remark-notes-plugin/styles.css` and `remark-notes-plugin/looks/*.css`,
 * which resolve to dist/. PostCSS, Autoprefixer, cssnano and their dependencies (svgo,
 * browserslist, nanoid, source-map-js) only touch that output, so a bad upgrade shows up
 * here and nowhere in the source-level tests. Run `yarn build` first.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const stylesheets = [
  'styles.css',
  ...readdirSync(join(root, 'looks'))
    .filter((file) => file.endsWith('.css'))
    .sort()
    .map((file) => `looks/${file}`)
]

/**
 * The hooks consumers style against: class names, attribute selectors (the looks select on
 * `data-remark-note`, `data-variant` and `data-remark-part`) and custom properties. Quotes are
 * normalised because cssnano drops them.
 */
function apiOf(css: string): Set<string> {
  const api = new Set<string>()
  postcss.parse(css).walk((node) => {
    if (node.type === 'rule') {
      for (const match of node.selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) api.add(`.${match[1]}`)
      for (const match of node.selector.matchAll(/\[\s*([\w-]+)\s*(?:([~|^$*]?=)\s*["']?([^"'\]]*?)["']?\s*)?\]/g)) {
        api.add(`[${match[1]}${match[2] ?? ''}${match[3] ?? ''}]`)
      }
    } else if (node.type === 'decl' && node.prop.startsWith('--')) {
      api.add(node.prop)
    } else if (node.type === 'atrule' && node.name === 'layer') {
      api.add(`@layer ${node.params.replace(/\s+/g, '')}`)
    }
  })
  return api
}

test('dist css: the source has stylesheets to compare', () => {
  assert.ok(stylesheets.length > 1, 'expected styles.css and at least one look')
})

for (const file of stylesheets) {
  test(`dist css: ${file} is built, parses and keeps its selectors, custom properties and layers`, () => {
    const builtPath = join(root, 'dist', file)
    assert.ok(existsSync(builtPath), `dist/${file} is missing: run yarn build first`)

    const source = apiOf(readFileSync(join(root, file), 'utf8'))
    const built = readFileSync(builtPath, 'utf8')
    assert.ok(built.trim().length > 0, `dist/${file} is empty`)
    const output = apiOf(built)

    assert.ok(source.size > 0, `${file} has nothing to compare`)
    assert.deepEqual([...source].filter((name) => !output.has(name)), [], `dist/${file} lost selectors, custom properties or layers`)
  })
}

test('dist css: the glass look keeps -webkit-backdrop-filter for browsers older than Safari 18', () => {
  // Unprefixed backdrop-filter is Baseline "newly available" (Safari 18, September 2024), not widely
  // available. Without a browserslist target in package.json, Autoprefixer follows the moving
  // "defaults" query and drops the prefix once browser data moves on.
  const glass = readFileSync(join(root, 'dist', 'looks', 'glass.css'), 'utf8')
  assert.ok(glass.includes('-webkit-backdrop-filter'), 'dist/looks/glass.css lost -webkit-backdrop-filter')
})

test('dist css: folding keeps its chevron and focus ring where light-dark() is unsupported', () => {
  // A var() that resolves to an unsupported light-dark() voids the whole declaration. In a
  // shorthand that takes the width and style along, so the chevron and the ring disappear.
  const css = readFileSync(join(root, 'dist', 'styles.css'), 'utf8')
  const voided: string[] = []
  let seen = 0
  postcss.parse(css).walkRules(/details.*summary/, (rule) => {
    rule.walkDecls(/^(border(-(top|right|bottom|left))?|outline)$/, (decl) => {
      seen++
      if (decl.value.includes('var(')) voided.push(decl.toString())
    })
  })
  assert.ok(seen >= 2, 'expected a chevron border and a focus outline')
  assert.deepEqual(voided, [])
})
