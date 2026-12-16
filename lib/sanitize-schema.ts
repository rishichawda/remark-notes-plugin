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
import { NOTE_VARIANTS } from './types/options.js'

const PARTS = ['header', 'icon', 'title', 'content'] as const

// Plugin classes are `[<classPrefix>-]remark-note` plus an optional type or part suffix.
const CLASS_PATTERN = new RegExp(
  `^(?:[\\w-]+-)?remark-note(?:-(?:${[...VALID_NOTE_TYPES, ...PARTS].join('|')}))?$`
)

// Icon path data: path commands, numbers and separators only.
const PATH_DATA_PATTERN = /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]+$/

const attributes = defaultSchema.attributes ?? {}

export const remarkNotesSanitizeSchema: Schema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'aside', 'svg', 'path'],
  strip: [...(defaultSchema.strip ?? []), 'style'],
  attributes: {
    ...attributes,
    aside: [
      ['className', CLASS_PATTERN],
      ['role', 'note'],
      ['dataRemarkNote', ...VALID_NOTE_TYPES],
      ['dataVariant', ...NOTE_VARIANTS]
    ],
    div: [...(attributes.div ?? []), ['className', CLASS_PATTERN], ['dataRemarkPart', ...PARTS]],
    span: [...(attributes.span ?? []), ['className', CLASS_PATTERN], ['dataRemarkPart', ...PARTS]],
    svg: [['viewBox', '0 0 24 24'], ['ariaHidden', 'true'], ['focusable', 'false']],
    path: [['d', PATH_DATA_PATTERN]]
  }
}
