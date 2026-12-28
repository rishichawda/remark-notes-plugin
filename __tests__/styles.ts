import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import postcss from 'postcss'
import { readFileSync, readdirSync } from 'node:fs'
import remarkNotes from '../index.js'
import { styles } from '../lib/styles.js'

test('remark-notes: styles should be automatically injected', async () => {
  const markdown = '> [!note]\n> Test note'
  
  const file = await unified()
    .use(remarkParse)
    .use(remarkNotes)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(markdown)
  
  const output = String(file)
  
  assert.ok(output.includes('<style>'), 'Styles should be injected')
  assert.ok(output.includes('data-remark-part="icon"'), 'CSS data-attribute selectors should be in injected styles')
})

test('remark-notes: styles should only be injected once', async () => {
  const markdown = `> [!note]
> Note 1

> [!tip]
> Tip 1

> [!important]
> Important 1`
  
  const file = await unified()
    .use(remarkParse)
    .use(remarkNotes)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(markdown)
  
  const output = String(file)
  const styleCount = (output.match(/<style>/g) || []).length
  
  assert.strictEqual(styleCount, 1, 'Styles should be injected exactly once')
})

test('remark-notes: injected CSS content should not be empty', async () => {
  const markdown = '> [!note]\n> Test note'
  
  const file = await unified()
    .use(remarkParse)
    .use(remarkNotes)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(markdown)
  
  const output = String(file)
  const styleMatch = output.match(/<style>(.*?)<\/style>/s)
  
  assert.ok(styleMatch, 'Should be able to extract style content')
  assert.ok(styleMatch[1].length > 0, 'Style content should not be empty')
})
test('remark-notes: styles are injected into every document processed by the same processor', async () => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkNotes)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })

  const first = String(await processor.process('> [!note]\n> First document'))
  const second = String(await processor.process('> [!tip]\n> Second document'))

  assert.strictEqual((first.match(/<style>/g) || []).length, 1, 'First document should carry the styles')
  assert.strictEqual((second.match(/<style>/g) || []).length, 1, 'Second document should carry the styles too')
})

const root = postcss.parse(styles)

function rulesIn(container: postcss.Container): postcss.Rule[] {
  const rules: postcss.Rule[] = []
  container.walkRules((rule) => { rules.push(rule) })
  return rules
}

test('remark-notes: the stylesheet is one cascade layer so host rules always win', () => {
  const layers = root.nodes.filter((n): n is postcss.AtRule => n.type === 'atrule')

  assert.equal(layers.length, 1, 'all CSS should sit in a single top-level at-rule')
  assert.equal(layers[0].name, 'layer')
  assert.equal(layers[0].params, 'remark-notes')
})

test('remark-notes: every selector is wrapped in :where() so specificity stays at zero', () => {
  const rules = rulesIn(root)

  assert.ok(rules.length > 0)
  for (const rule of rules) {
    for (const selector of rule.selectors) {
      assert.ok(selector.startsWith(':where('), `selector should start with :where(): ${selector}`)
    }
  }
})

test('remark-notes: selectors use data attributes, never class names or element names', () => {
  assert.ok(!styles.includes('[class*='), 'no substring class selectors')
  assert.ok(!/\bblockquote\b/.test(styles), 'no blockquote selectors')
  assert.ok(!/\.remark-note/.test(styles), 'no class selectors for the note')
})

// Lightness-ladder palette (one OKLCH ladder): rule/icon color then title text color.
const PALETTE = {
  note: { light: ['#4c83c0', '#2f6094'], dark: ['#8dc2fe', '#bcdbff'] },
  tip: { light: ['#499442', '#2f6e2a'], dark: ['#87d47f', '#aaeca2'] },
  important: { light: ['#a25ec2', '#7b3d97'], dark: ['#dfa1fe', '#ecc8ff'] },
  warning: { light: ['#cf7e00', '#854f02'], dark: ['#ffb15e', '#ffcd9b'] },
  caution: { light: ['#d1433f', '#b02a27'], dark: ['#ff8f89', '#ffc4c0'] },
  quote: { light: ['#7c7f92', '#5a5c6f'], dark: ['#adafc4', '#d3d6ec'] },
  bonus: { light: ['#209385', '#046d61'], dark: ['#6bd3c2', '#96eadc'] }
}

test('remark-notes: every type has its light and dark rule and text colors', () => {
  for (const [type, modes] of Object.entries(PALETTE)) {
    const rule = rulesIn(root).find((r) => r.selector === `:where([data-remark-note="${type}"])`)
    assert.ok(rule, `${type} should have a token rule`)

    const css = rule.toString().toLowerCase()
    for (const hex of [...modes.light, ...modes.dark]) {
      assert.ok(css.includes(hex), `${type} should define ${hex}`)
    }
  }
})

test('remark-notes: dark mode follows the OS and the host theme hooks, with a light override', () => {
  assert.ok(styles.includes('prefers-color-scheme:dark') || styles.includes('prefers-color-scheme: dark'))
  assert.ok(styles.includes('[data-theme="dark"]'))
  assert.ok(styles.includes('.dark'))
  assert.ok(styles.includes('[data-theme="light"]'))
})

test('remark-notes: forced-colors and print are handled', () => {
  assert.ok(/@media\s*\(forced-colors:\s*active\)/.test(styles))
  assert.ok(/@media\s*print/.test(styles))
})

test('remark-notes: the tint is built from the type tokens with color-mix in oklab', () => {
  assert.ok(styles.includes('color-mix(in oklab'))
  assert.ok(!styles.includes('in oklch'))
})

test('remark-notes: the tint percentages grow with severity', () => {
  const tokens = (type: string) => {
    // A type's own rule wins over the base rule's defaults
    const own = rulesIn(root).find((r) => r.selector === `:where([data-remark-note="${type}"])`)
    const base = rulesIn(root).find((r) => r.selector === ':where([data-remark-note])')
    const get = (prop: string) => [own, base]
      .map((rule) => rule?.nodes.find((n): n is postcss.Declaration => n.type === 'decl' && n.prop === prop)?.value)
      .find((value) => value !== undefined)
    return [get('--rn-border-mix'), get('--rn-bg-mix')]
  }

  assert.deepEqual(tokens('note'), ['18%', '6%'])
  assert.deepEqual(tokens('tip'), ['22%', '8%'])
  assert.deepEqual(tokens('important'), ['30%', '10%'])
  assert.deepEqual(tokens('warning'), ['48%', '12%'])
  assert.deepEqual(tokens('caution'), ['48%', '12%'])
})

test('remark-notes: --rn-rule and --rn-text are host inputs the stylesheet never declares', () => {
  // A custom property set on the note itself would shadow the same token set on an
  // ancestor (.prose, :root), so the stylesheet may only read them, with a fallback.
  const declared: string[] = []
  root.walkDecls((decl) => {
    if (decl.prop === '--rn-rule' || decl.prop === '--rn-text') declared.push(`${decl.parent && (decl.parent as postcss.Rule).selector}: ${decl.prop}`)
  })

  assert.deepEqual(declared, [])
  assert.ok(styles.includes('var(--rn-rule,'), 'the rule color reads --rn-rule with a mode fallback')
  assert.ok(styles.includes('var(--rn-text,'), 'the text color reads --rn-text with a mode fallback')
})

function atRules(container: postcss.Container, name: string): postcss.AtRule[] {
  const found: postcss.AtRule[] = []
  container.walkAtRules(name, (rule) => { found.push(rule) })
  return found
}

test('remark-notes: the layer order is declared as core, looks, types, modes so a look always beats the core', () => {
  const outer = root.nodes.find((n): n is postcss.AtRule => n.type === 'atrule')!
  const order = (outer.nodes ?? []).find((n): n is postcss.AtRule => n.type === 'atrule' && n.name === 'layer' && !n.nodes)

  assert.equal(order?.params, 'core, looks, types, modes')
  const named = (outer.nodes ?? []).filter((n): n is postcss.AtRule => n.type === 'atrule' && n.name === 'layer' && !!n.nodes)
  assert.deepEqual(named.map((n) => n.params), ['core', 'types', 'modes'])
})

test('remark-notes: forced colors and print live in the modes layer so no look can override them', () => {
  const modes = atRules(root, 'layer').find((n) => n.params === 'modes')!

  assert.ok(atRules(modes, 'media').some((m) => /forced-colors/.test(m.params)))
  assert.ok(atRules(modes, 'media').some((m) => /print/.test(m.params)))
  const core = atRules(root, 'layer').find((n) => n.params === 'core')!
  assert.ok(!atRules(core, 'media').some((m) => /forced-colors|print/.test(m.params)))
})

test('remark-notes: the scheme switch sets color-scheme on the note and palettes use light-dark()', () => {
  const schemeOf = (selectorPart: string) => rulesIn(root)
    .filter((r) => r.selector.includes(selectorPart))
    .flatMap((r) => r.nodes.filter((n): n is postcss.Declaration => n.type === 'decl' && n.prop === 'color-scheme').map((d) => d.value))

  assert.deepEqual(schemeOf(':where([data-remark-note])').slice(0, 1), ['light'], 'light is the default scheme')
  assert.ok(schemeOf('[data-theme="dark"]').includes('dark'))
  assert.ok(schemeOf('[data-theme="light"]').includes('light'))
  const media = atRules(root, 'media').find((m) => /prefers-color-scheme/.test(m.params))!
  assert.ok(rulesIn(media).some((r) => r.nodes.some((n) => n.type === 'decl' && n.prop === 'color-scheme' && n.value === 'dark')))
  assert.ok(styles.includes('light-dark(var(--rn-light-rule), var(--rn-dark-rule))'))
})

test('remark-notes: surface, ink and on-rule are host inputs with a scheme default, never declared', () => {
  const declared: string[] = []
  root.walkDecls((decl) => {
    if (['--rn-surface', '--rn-ink', '--rn-on-rule'].includes(decl.prop)) declared.push(decl.prop)
  })

  assert.deepEqual(declared, [])
  assert.ok(styles.includes('var(--rn-surface, light-dark(#ffffff, #1b1b1f))'))
  assert.ok(styles.includes('var(--rn-ink, light-dark(#14181c, #f3f3f5))'))
  assert.ok(styles.includes('var(--rn-on-rule, light-dark(var(--rn-light-on-rule), var(--rn-dark-on-rule)))'))
})

test('remark-notes: every type defines the ink for solid fills in both schemes', () => {
  const INK = {
    note: ['#0b0b0d', '#0b0b0d'], tip: ['#0b0b0d', '#0b0b0d'], important: ['#0b0b0d', '#0b0b0d'],
    warning: ['#0b0b0d', '#0b0b0d'], quote: ['#0b0b0d', '#0b0b0d'], caution: ['#ffffff', '#0b0b0d'], bonus: ['#0b0b0d', '#0b0b0d']
  }
  for (const [type, [light, dark]] of Object.entries(INK)) {
    const rule = rulesIn(root).find((r) => r.selector === `:where([data-remark-note="${type}"])`)!
    const get = (prop: string) => rule.nodes.find((n): n is postcss.Declaration => n.type === 'decl' && n.prop === prop)?.value
    assert.equal(get('--rn-light-on-rule'), light, `${type} light ink`)
    assert.equal(get('--rn-dark-on-rule'), dark, `${type} dark ink`)
  }
})

test('remark-notes: the styles module has no default export', async () => {
  // Docusaurus loads the config through jiti with default-export interop. A module that has a
  // default export is replaced by it, so index.ts would read `undefined.styles` and the injected
  // <style> would hold the text "undefined".
  const mod = await import('../lib/styles.js')
  assert.deepEqual(Object.keys(mod), ['styles'])
})

const SIZED_PROPS = /^(font-size|line-height|padding.*|margin.*|gap|width|height|inset.*)$/
const sizingRules = () => rulesIn(postcss.parse(styles))
const valueOf = (rule: postcss.Rule, prop: string) =>
  rule.nodes.find((n): n is postcss.Declaration => n.type === 'decl' && n.prop === prop)?.value

test('remark-notes: sizing: no px in text or spacing properties', () => {
  const px: string[] = []
  postcss.parse(styles).walkDecls(SIZED_PROPS, (decl) => { if (/\dpx\b/.test(decl.value)) px.push(decl.toString()) })
  assert.deepEqual(px, [])
})

test('remark-notes: sizing: the note reads --rn-font-size', () => {
  const note = sizingRules().find((r) => r.selector === ':where([data-remark-note])')!
  assert.equal(valueOf(note, 'font-size'), 'var(--rn-font-size, 1em)')
  const declared: string[] = []
  postcss.parse(styles).walkDecls('--rn-font-size', (decl) => { declared.push(decl.toString()) })
  assert.deepEqual(declared, [])
})

test('remark-notes: sizing: quote has no body size of its own', () => {
  const sized = sizingRules().filter((r) => /quote/.test(r.selector) && /content/.test(r.selector) && (valueOf(r, 'font-size') || valueOf(r, 'line-height')))
  assert.deepEqual(sized.map((r) => r.selector), [])
})

test('remark-notes: sizing: nested notes do not compound', () => {
  const selectors = sizingRules().map((r) => r.selector)
  const nested = selectors.indexOf(':where([data-remark-note] [data-remark-note])')
  assert.ok(nested > selectors.indexOf(':where([data-remark-note])'), 'the reset follows the note rule')
  assert.equal(valueOf(sizingRules()[nested], 'font-size'), '1em')
})

test('remark-notes: sizing: body headings are capped', () => {
  const heading = (tags: string) => sizingRules().find((r) => r.selector === `:where([data-remark-note] [data-remark-part="content"] :is(${tags}))`)
  assert.equal(valueOf(heading('h1, h2')!, 'font-size'), '1.125em')
  assert.equal(valueOf(heading('h3, h4, h5, h6')!, 'font-size'), '1em')
})

test('remark-notes: a type with no rules of its own gets the quote palette and the note watermark', async () => {
  const declsOf = (file: string, selector: string) => {
    const found = new Map<string, string>()
    postcss.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')).walkRules((rule) => {
      if (rule.selector === selector) rule.walkDecls((d) => { found.set(d.prop, d.value) })
    })
    return found
  }
  const base = declsOf('styles.css', ':where([data-remark-note])')
  const quote = declsOf('styles.css', ':where([data-remark-note="quote"])')
  for (const mode of ['light', 'dark']) {
    for (const part of ['rule', 'text', 'on-rule']) {
      const token = `--rn-${mode}-${part}`
      assert.ok(quote.get(token), token)
      assert.equal(base.get(token), quote.get(token), token)
    }
  }
  const watermark = declsOf('looks/eyebrow.css', ':where([data-remark-note][data-variant="eyebrow"])::after')
  const note = declsOf('looks/eyebrow.css', ':where([data-remark-note="note"][data-variant="eyebrow"])::after')
  assert.equal(watermark.get('mask-image'), note.get('mask-image'))
})

test('remark-notes: eyebrow draws a caution watermark from the octagon icon', () => {
  const eyebrow = readFileSync(new URL('../looks/eyebrow.css', import.meta.url), 'utf8')
  assert.match(eyebrow, /data-remark-note="caution"\]\[data-variant="eyebrow"\]\)::after \{[^}]*M8\.3%202\.8h7\.4/)
})

const sheets = ['styles.css', ...readdirSync(new URL('../looks', import.meta.url)).map((f) => `looks/${f}`)]
const sheet = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8')

test('folding styles: every rule for a note\'s own header also reaches a folding note\'s header', () => {
  const child = / > \[data-remark-part="header"\]/
  for (const name of sheets) {
    postcss.parse(sheet(name)).walkRules((rule) => {
      const direct = rule.selectors.filter((s) => child.test(s) && !s.includes('details'))
      if (direct.length === 0) return
      assert.equal(rule.selectors.length, direct.length * 2, `${name}: ${rule.selector}`)
      assert.equal(rule.selectors.filter((s) => s.includes(' > details > [data-remark-part="header"]')).length, direct.length, name)
    })
  }
})

test('folding styles: summary draws a chevron that turns, and a focus ring', () => {
  const css = sheet('styles.css')
  assert.ok(css.includes('summary)::-webkit-details-marker'))
  assert.match(css, /summary\)::after \{[^}]*content: "";[^}]*margin-inline-start: auto;/)
  assert.match(css, /details\[open\] > summary\)::after \{[^}]*rotate\(45deg\)/)
  assert.match(css, /summary:focus-visible\) \{[^}]*outline: 2px solid/)
  assert.match(css, /prefers-reduced-motion: no-preference/)
})

test('folding styles: the focus ring sits outside the label, so it takes the title color', () => {
  assert.match(sheet('styles.css'), /summary:focus-visible\) \{[^}]*outline: 2px solid var\(--_rn-text\)/)
  assert.match(sheet('looks/band.css'), /summary:focus-visible\) \{[^}]*outline-color: var\(--_rn-mark/)
})

test('folding styles: pill and neo put the chevron at the note edge, outside the label', () => {
  for (const look of ['pill', 'neo']) {
    const css = sheet(`looks/${look}.css`)
    assert.match(css, /summary\)::after \{[^}]*position: absolute;[^}]*inset-inline-end: 0;[^}]*border-color: var\(--_rn-text\)/, look)
    assert.ok(!css.includes('--_rn-mark'), `${look}: the chevron no longer takes the label ink`)
  }
  // A transform makes the label the containing block, which would pull the chevron back into it
  assert.match(sheet('looks/neo.css'), /> details > summary\) \{[^}]*transform: none/)
})

test('folding styles: resets what docs themes put on every details and summary', () => {
  const css = sheet('styles.css')
  const rule = (selector: string) => {
    let found: Record<string, string> = {}
    postcss.parse(css).walkRules((node) => {
      if (node.selector === selector) node.walkDecls((decl) => { found = { ...found, [decl.prop]: decl.value } })
    })
    return found
  }
  const details = rule(':where([data-remark-note] > details)')
  assert.deepEqual([details.margin, details.padding, details.border, details.background], ['0', '0', '0', 'none'])
  const summary = rule(':where([data-remark-note] > details > summary)')
  assert.deepEqual([summary['margin-inline'], summary.padding], ['0', '0'])
  assert.equal(rule(':where([data-remark-note] > details > summary)::before').content, 'none')
})
