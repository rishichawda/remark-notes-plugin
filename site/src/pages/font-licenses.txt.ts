// The copyright notices and license of the self-hosted fonts, read from the font packages the
// site depends on, so a font added or updated brings its own notice.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Resolved from the working folder (the site folder): the build bundles this file.
const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')

export function GET() {
  const fonts = Object.keys(JSON.parse(read('package.json')).dependencies).filter((name) => name.startsWith('@fontsource'))
  const notices = fonts.map((name) => `${name}\n\n${read(`node_modules/${name}/LICENSE`).trim()}\n`)
  return new Response(notices.join(`\n${'-'.repeat(72)}\n\n`), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
