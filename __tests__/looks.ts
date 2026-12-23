import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { NOTE_VARIANTS } from '../lib/types/options.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const LOOKS_DIR = join(__dirname, '..', 'looks')
const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'))

// Every look stylesheet present must satisfy the invariants below.
const SHIPPED = existsSync(LOOKS_DIR) ? readdirSync(LOOKS_DIR).map((f) => f.slice(0, -4)).sort() : []

const nonDefault = NOTE_VARIANTS.filter((v) => v !== 'tint')

test('remark-notes: the looks directory only holds known looks', () => {
  const files = existsSync(LOOKS_DIR) ? readdirSync(LOOKS_DIR) : []

  for (const file of files) {
    assert.ok(file.endsWith('.css'), `${file} should be a stylesheet`)
    assert.ok((nonDefault as readonly string[]).includes(file.slice(0, -4)), `${file} should be named after a variant`)
  }
})

test('remark-notes: every variant except the default has a look stylesheet', () => {
  for (const variant of nonDefault) {
    assert.ok(existsSync(join(LOOKS_DIR, `${variant}.css`)), `looks/${variant}.css is missing`)
  }
})

test('remark-notes: every look is exported and built', () => {
  assert.match(pkg.exports['./looks/*.css'], /^\.\/.+\/looks\/\*\.css$/, 'the exports map should expose every look file')
  assert.ok(pkg.scripts['build:css'].includes('looks/*.css'), 'build:css should build the looks')
  assert.ok(pkg.scripts['build:css'].includes('--dir'), 'build:css should write the looks to an output directory')
})

for (const look of SHIPPED) {
  const css = readFileSync(join(LOOKS_DIR, `${look}.css`), 'utf8')
  const root = postcss.parse(css)

  test(`remark-notes: ${look} look is one layer that declares the shared layer order and fills the looks layer`, () => {
    const outer = root.nodes.filter((n): n is postcss.AtRule => n.type === 'atrule')

    assert.equal(outer.length, 1)
    assert.equal(outer[0].params, 'remark-notes')
    const inner = (outer[0].nodes ?? []).filter((n): n is postcss.AtRule => n.type === 'atrule')
    assert.equal(inner[0].params, 'core, looks, types, modes', 'the order statement comes first')
    for (const layer of inner.slice(1)) assert.ok(['looks', 'modes'].includes(layer.params), `unexpected layer ${layer.params}`)
    assert.ok(inner.some((l) => l.params === 'looks' && !!l.nodes?.length))
  })

  test(`remark-notes: ${look} look selects only its variant through data attributes at zero specificity`, () => {
    const selectors: string[] = []
    root.walkRules((rule) => { selectors.push(...rule.selectors) })

    assert.ok(selectors.length > 0)
    for (const selector of selectors) {
      assert.ok(selector.startsWith(':where('), `selector should start with :where(): ${selector}`)
      assert.ok(selector.includes(`[data-variant="${look}"]`), `selector should target the ${look} variant: ${selector}`)
      assert.ok(!selector.includes('.remark-note') && !selector.includes('[class'), `no class selectors: ${selector}`)
    }
  })

  test(`remark-notes: ${look} look never declares the host input tokens`, () => {
    const declared: string[] = []
    root.walkDecls((decl) => {
      if (['--rn-rule', '--rn-text', '--rn-on-rule', '--rn-surface', '--rn-ink'].includes(decl.prop)) declared.push(decl.prop)
    })

    assert.deepEqual(declared, [])
  })

  test(`remark-notes: ${look} look handles forced colors in the modes layer`, () => {
    const outer = root.nodes.find((n): n is postcss.AtRule => n.type === 'atrule')!
    const modes = outer.nodes!.find((n): n is postcss.AtRule => n.type === 'atrule' && n.params === 'modes')

    assert.ok(modes, 'the look should have a modes layer')
    const media = modes.nodes!.filter((n): n is postcss.AtRule => n.type === 'atrule' && n.name === 'media').map((m) => m.params)
    assert.ok(media.some((p) => /forced-colors/.test(p)))
  })
}

const lookSource = (look: string) => readFileSync(join(LOOKS_DIR, `${look}.css`), 'utf8')

test('remark-notes: neo halves its border and shadow on narrow screens', () => {
  assert.match(lookSource('neo'), /@media \(max-width: 480px\)[\s\S]*--_rn-neo-offset\) \/ 2/)
})

test('remark-notes: gradient keeps a solid border where oklch gradients are unsupported', () => {
  const css = lookSource('gradient')
  const root = postcss.parse(css)
  let supports = 0
  root.walkAtRules('supports', (rule) => {
    supports++
    assert.match(rule.params, /oklch/)
    assert.match(rule.toString(), /border-color: transparent/)
  })
  assert.equal(supports, 1)
  // The base rule carries the fallback, so the gradient must not be set outside @supports.
  root.walkDecls('background', (decl) => {
    if (decl.parent?.parent?.type !== 'atrule' || (decl.parent.parent as postcss.AtRule).name !== 'supports') {
      assert.ok(!/gradient/.test(decl.value), 'gradient background outside @supports')
    }
  })
})

test('remark-notes: glass drops its blur under reduced transparency', () => {
  assert.match(lookSource('glass'), /@media \(prefers-reduced-transparency: reduce\)[\s\S]*backdrop-filter: none/)
})

test('remark-notes: terminal text fills the width of its frame', () => {
  const root = postcss.parse(lookSource('terminal'))
  const capped: string[] = []
  root.walkDecls(/^max-(inline-size|width)$/, (decl) => { capped.push(decl.toString()) })

  assert.deepEqual(capped, [])
})
