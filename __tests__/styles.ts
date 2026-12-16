import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import postcss from 'postcss'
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

// Balanced palette: rule/icon color then title text color.
const PALETTE = {
  note: { light: ['#558ac3', '#386697'], dark: ['#b0d5fe', '#d7eaff'] },
  tip: { light: ['#45882d', '#35701f'], dark: ['#a9e496', '#bcefad'] },
  important: { light: ['#904baf', '#692d84'], dark: ['#ca8fe7', '#e8bbff'] },
  warning: { light: ['#a26209', '#824d03'], dark: ['#faae5b', '#fbb976'] },
  quote: { light: ['#696c89', '#50536c'], dark: ['#a6aac5', '#b9bcd3'] },
  bonus: { light: ['#068b77', '#00594c'], dark: ['#6bceb9', '#98ead7'] }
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

  assert.deepEqual(tokens('note'), ['22%', '8%'])
  assert.deepEqual(tokens('important'), ['28%', '9%'])
  assert.deepEqual(tokens('warning'), ['46%', '11%'])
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
