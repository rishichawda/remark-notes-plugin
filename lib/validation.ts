/**
 * Note type validation and alias resolution
 * 
 * @module lib/validation
 */

import { VALID_NOTE_TYPES, ValidNoteType } from './icons-hast.js'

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
  caution: 'warning',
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
