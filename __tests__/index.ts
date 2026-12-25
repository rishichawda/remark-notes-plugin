import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkNotes from '../index.js'
import remarkRehype from 'remark-rehype'
import rehypeRaw from 'rehype-raw'
import rehypeStringify from 'rehype-stringify'
import rehypeParse from 'rehype-parse'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const FIXTURE_TYPES = ['note', 'tip', 'important', 'warning', 'caution', 'quote', 'bonus']
const FIXTURE_DIR = join(__dirname, '__fixtures__')

function parseHtmlToHast(html: string) {
  return unified().use(rehypeParse, { fragment: true }).parse(html)
}

// Remove position data from HAST tree for comparison
function stripPositions(node: any): any {
  if (!node) return node
  
  const { position, ...rest } = node
  
  if (rest.children) {
    rest.children = rest.children.map(stripPositions)
  }
  
  return rest
}

for (const type of FIXTURE_TYPES) {
  test(`remark-notes: ${type} fixture`, async (t) => {
    const inputPath = join(FIXTURE_DIR, type, 'input.md')
    const outputPath = join(FIXTURE_DIR, type, 'output.html')
    const inputMd = readFileSync(inputPath, 'utf8')
    const expectedHtml = readFileSync(outputPath, 'utf8')

    // Run plugin pipeline (testing zero-config with allowDangerousHtml)
    const result = await unified()
      .use(remarkParse)
      .use(remarkNotes)
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(rehypeRaw)  // Process raw HTML nodes (SVG icons and element structure)
      .use(rehypeStringify)
      .process(inputMd)
    const actualHtml = String(result)

    // Remove style tag from actual output
    const cleanActual = actualHtml.replace(/<style>[\s\S]*?<\/style>\s*/, '')
    
    // Parse both to HAST and strip positions for stable comparison
    const actualHast = stripPositions(parseHtmlToHast(cleanActual))
    const expectedHast = stripPositions(parseHtmlToHast(expectedHtml))

    // Compare the full HAST structure
    assert.deepEqual(actualHast, expectedHast, `${type} fixture should match expected output`)
  })
}

test('remark-notes: icons are hidden from assistive technology', async () => {
  for (const type of ['note', 'tip', 'important', 'warning', 'caution', 'quote', 'bonus']) {
    const file = await unified()
      .use(remarkParse)
      .use(remarkNotes, { injectStyles: false })
      .use(remarkRehype)
      .use(rehypeStringify)
      .process(`> [!${type}]\n> Body`)

    const svg = String(file).match(/<svg[^>]*>/)?.[0] ?? ''

    assert.ok(svg.includes('aria-hidden="true"'), `${type} icon should have aria-hidden="true"`)
    assert.ok(svg.includes('focusable="false"'), `${type} icon should have focusable="false"`)
  }
})
