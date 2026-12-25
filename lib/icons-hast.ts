/**
 * Hast (Hypertext Abstract Syntax Tree) representations of note icons
 *
 * Each icon is two paths on a 24 grid: `body` (the outline, tinted by CSS) and
 * `mark` (the glyph drawn over it). Stroke, caps and the body tint come from CSS
 * tokens on the svg, never from per-path attributes.
 *
 * @module lib/icons-hast
 */

import type { Element } from 'hast'

/**
 * Canonical note types supported by the plugin
 */
export const VALID_NOTE_TYPES = ['note', 'tip', 'important', 'warning', 'caution', 'quote', 'bonus'] as const

/**
 * Type for valid note type strings
 */
export type ValidNoteType = typeof VALID_NOTE_TYPES[number]

/**
 * Icon geometry per type. An empty `mark` means the icon has no glyph path.
 */
const ICON_PATHS: Record<ValidNoteType, { body: string; mark: string }> = {
  note: {
    body: 'M7 2.5h7.5l5 5V19a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 19V5A2.5 2.5 0 0 1 7 2.5Z',
    mark: 'M14.5 2.5v3.5a1.5 1.5 0 0 0 1.5 1.5h3.5M8.5 12.5h7M8.5 16.5h4'
  },
  tip: {
    body: 'M9 17v-1.2c0-.8-.3-1.3-.9-1.9A6.2 6.2 0 0 1 6 9.5a6 6 0 0 1 12 0c0 1.9-.8 3.5-2.1 4.4-.6.5-.9 1.1-.9 1.9V17H9Z',
    mark: 'M9.5 20.5h5'
  },
  important: {
    body: 'M6 3.5h12A2.5 2.5 0 0 1 20.5 6v8a2.5 2.5 0 0 1-2.5 2.5h-5.5L8 21v-4.5H6A2.5 2.5 0 0 1 3.5 14V6A2.5 2.5 0 0 1 6 3.5Z',
    mark: 'M12 7.3v3.7M12 13.6h.01'
  },
  warning: {
    body: 'M12 3.5 21.2 19.5H2.8L12 3.5Z',
    mark: 'M12 9.8v3.6M12 16.4h.01'
  },
  caution: {
    body: 'M8.3 2.8h7.4l5.5 5.5v7.4l-5.5 5.5H8.3l-5.5-5.5V8.3Z',
    mark: 'M12 7.6v5M12 16.2h.01'
  },
  quote: {
    body: 'M3 13c0-3.4 1.9-5.8 5.3-6.6l.7 1.7c-1.8.6-2.7 1.7-2.8 3.3H9.4V17H3v-4ZM14 13c0-3.4 1.9-5.8 5.3-6.6l.7 1.7c-1.8.6-2.7 1.7-2.8 3.3H20.4V17H14v-4Z',
    mark: ''
  },
  bonus: {
    body: 'M12 3c.7 5.3 3.7 8.3 9 9-5.3.7-8.3 3.7-9 9-.7-5.3-3.7-8.3-9-9 5.3-.7 8.3-3.7 9-9Z',
    mark: ''
  }
}

function path(d: string): Element {
  return { type: 'element', tagName: 'path', properties: { d }, children: [] }
}

export function createIcon({ body, mark }: { body: string; mark?: string }): Element {
  return {
    type: 'element',
    tagName: 'svg',
    properties: {
      viewBox: '0 0 24 24',
      ariaHidden: 'true',
      focusable: 'false'
    },
    children: mark ? [path(body), path(mark)] : [path(body)]
  }
}

/**
 * Builds the hast icon element for each canonical note type
 *
 * @param overrides - Custom `body` and optional `mark` paths per type; types left out keep the built-in icon
 */
export function createIconMap(
  overrides: Partial<Record<ValidNoteType, { body: string; mark?: string }>> = {}
): Record<ValidNoteType, Element> {
  return Object.fromEntries(
    VALID_NOTE_TYPES.map((type) => [type, createIcon(overrides[type] ?? ICON_PATHS[type])])
  ) as Record<ValidNoteType, Element>
}
