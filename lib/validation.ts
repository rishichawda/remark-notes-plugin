/**
 * Note type validation and alias resolution
 * 
 * @module lib/validation
 */

import { VALID_NOTE_TYPES, ValidNoteType } from './icons-hast.js'
import type { CustomNoteType } from './types/options.js'

/**
 * Type guard to check if a string is a valid note type
 * 
 * @param type - The string to check
 * @returns True if the type is a valid note type, false otherwise
 * 
 * @example
 * ```typescript
 * if (isValidNoteType(noteType)) {
 *   // TypeScript now knows noteType is ValidNoteType
 * }
 * ```
 */
export function isValidNoteType(type: string): type is ValidNoteType {
  return VALID_NOTE_TYPES.includes(type as ValidNoteType)
}

/**
 * Alternative marker names that render as a canonical type (matched case-insensitively)
 */
export const NOTE_ALIASES: Record<string, ValidNoteType> = {
  info: 'note',
  hint: 'tip',
  attention: 'warning',
  danger: 'warning',
  error: 'warning',
  cite: 'quote'
}

/**
 * Resolves a marker name (canonical or alias, any case) to its canonical note type
 *
 * @param name - The text between `[!` and `]`
 * @returns The canonical type, or undefined if the name is not a known type or alias
 */
export function resolveNoteType(name: string): ValidNoteType | undefined {
  const lower = name.toLowerCase()
  if (isValidNoteType(lower)) return lower
  return Object.prototype.hasOwnProperty.call(NOTE_ALIASES, lower) ? NOTE_ALIASES[lower] : undefined
}

/**
 * Checks the keys of an option that is set per built-in type
 *
 * @throws Error for a key that is not a built-in type: the value would never be used
 */
export function checkTypeKeys(option: 'titles' | 'icons', values: object): void {
  for (const key of Object.keys(values)) {
    if (!isValidNoteType(key)) {
      throw new Error(
        `remark-notes: unknown type "${key}" in ${option}. Use one of: ${VALID_NOTE_TYPES.join(', ')}. ` +
        `For a type of your own, set ${option === 'titles' ? 'title' : 'icon'} in types`
      )
    }
  }
}

/** The `data-remark-part` values; each is also a class suffix */
export const NOTE_PARTS = ['header', 'icon', 'title', 'content']

/**
 * Adds the types of the `types` option to the built-in ones
 *
 * @returns `custom`, the definitions by lowercase name, and `resolve`, which maps a marker name to its type
 * @throws Error for a name or alias that a marker cannot hold or that is already taken
 */
export function resolveTypes(types: Record<string, CustomNoteType> = {}) {
  const custom = new Map<string, CustomNoteType>()
  const markers = new Map<string, string>()

  for (const [key, definition] of Object.entries(types)) {
    const type = key.toLowerCase()
    if (typeof definition !== 'object' || definition === null || !Array.isArray(definition.aliases ?? [])) {
      throw new Error(`remark-notes: "${key}" in types needs an object, with aliases as an array`)
    }
    for (const raw of [key, ...(definition.aliases ?? [])]) {
      const marker = raw.toLowerCase()
      if (!/^\w+$/.test(marker)) {
        throw new Error(`remark-notes: "${raw}" in types can only use letters, digits and _`)
      }
      // A part name would give the note the class of that part
      if (resolveNoteType(marker) || NOTE_PARTS.includes(marker) || markers.has(marker)) {
        throw new Error(`remark-notes: "${raw}" in types is already taken`)
      }
      markers.set(marker, type)
    }
    custom.set(type, definition)
  }

  return {
    custom,
    resolve: (name: string): string | undefined => resolveNoteType(name) ?? markers.get(name.toLowerCase())
  }
}
