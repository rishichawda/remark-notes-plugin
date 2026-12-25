/**
 * Test that package.json declares the right dependencies
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const dependencies: Record<string, string> = pkg.dependencies ?? {}
const devDependencies: Record<string, string> = pkg.devDependencies ?? {}

test('package: unrelated stub packages are not runtime dependencies', () => {
  // "hast", "unist" and "mdast" on npm are empty or renamed packages that carry
  // no types. The types live in @types/hast, @types/unist and @types/mdast.
  for (const stub of ['hast', 'unist', 'mdast']) {
    assert.ok(!(stub in dependencies), `${stub} should not be a runtime dependency`)
    assert.ok(!(stub in devDependencies), `${stub} should not be a dev dependency`)
  }
})

test('package: types referenced by the published declarations are runtime dependencies', () => {
  // dist/*.d.ts import types from "unist" and "hast", so consumers need them installed
  for (const name of ['@types/unist', '@types/hast']) {
    assert.ok(name in dependencies, `${name} should be a runtime dependency`)
  }
})

test('package: mdast types are available for the build', () => {
  assert.ok(
    '@types/mdast' in dependencies || '@types/mdast' in devDependencies,
    '@types/mdast should be declared'
  )
})

test('package: the keywords the Astro integrations directory reads are present', () => {
  assert.ok(pkg.keywords.includes('withastro'))
})

test('package: the supported Node floor is declared', () => {
  assert.equal(pkg.engines?.node, '>=22')
})
