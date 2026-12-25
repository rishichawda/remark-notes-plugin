/**
 * Sanitizer schema for `rehype-sanitize` that keeps the markup this plugin writes
 *
 * The default `rehype-sanitize` schema strips `<aside>`, `<svg>`, `<path>`, the class
 * names and the data attributes, which removes the callout. This schema extends the
 * default with exactly what the plugin emits, restricting every attribute value to
 * what the plugin can write, so author-written markup stays as locked down as before.
 *
 * The injected `<style>` element is not allowed (author-written `<style>` would be
 * a CSS injection): the schema removes it together with its text. When you sanitize,
 * set `injectStyles: false` and import `remark-notes-plugin/styles.css` yourself.
 *
 * @module lib/sanitize-schema
 */

import { defaultSchema } from 'hast-util-sanitize'
import type { Schema } from 'hast-util-sanitize'
import { VALID_NOTE_TYPES } from './icons-hast.js'
import { NOTE_VARIANTS, type RemarkNotesOptions } from './types/options.js'
import { NOTE_PARTS, resolveTypes } from './validation.js'

// Icon path data: path commands, numbers and separators only.
const PATH_DATA_PATTERN = /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]+$/

const attributes = defaultSchema.attributes ?? {}

/**
 * The sanitize schema for a site that declares its own note types: pass the same `types`
 * as to the plugin
 */
export function createRemarkNotesSanitizeSchema({ types }: Pick<RemarkNotesOptions, 'types'> = {}): Schema {
  const names = [...VALID_NOTE_TYPES, ...resolveTypes(types).custom.keys()]
  // Plugin classes are `[<classPrefix>-]remark-note` plus an optional type or part suffix.
  const classPattern = new RegExp(`^(?:[\\w-]+-)?remark-note(?:-(?:${[...names, ...NOTE_PARTS].join('|')}))?$`)

  return {
    ...defaultSchema,
    tagNames: [...(defaultSchema.tagNames ?? []), 'aside', 'details', 'summary', 'svg', 'path'],
    strip: [...(defaultSchema.strip ?? []), 'style'],
    attributes: {
      ...attributes,
      aside: [
        ['className', classPattern],
        ['role', 'note'],
        ['dataRemarkNote', ...names],
        ['dataVariant', ...NOTE_VARIANTS]
      ],
      div: [...(attributes.div ?? []), ['className', classPattern], ['dataRemarkPart', ...NOTE_PARTS]],
      span: [...(attributes.span ?? []), ['className', classPattern], ['dataRemarkPart', ...NOTE_PARTS]],
      details: [...(attributes.details ?? []), 'open'],
      summary: [...(attributes.summary ?? []), ['className', classPattern], ['dataRemarkPart', ...NOTE_PARTS]],
      svg: [['viewBox', '0 0 24 24'], ['ariaHidden', 'true'], ['focusable', 'false']],
      path: [['d', PATH_DATA_PATTERN]]
    }
  }
}

export const remarkNotesSanitizeSchema: Schema = createRemarkNotesSanitizeSchema()
