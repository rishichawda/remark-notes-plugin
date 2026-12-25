import { createRemarkNotes } from './lib/plugin.js'

// Browser-safe entry: same markup as the root entry, never injects styles, imports no Node built-ins.
// Export types for public API
export type { RemarkNotesOptions, NoteVariant, CustomNoteType } from './lib/types/options.js'
export { remarkNotesSanitizeSchema, createRemarkNotesSanitizeSchema } from './lib/sanitize-schema.js'
export type { ValidNoteType } from './lib/icons-hast.js'

export default createRemarkNotes(undefined)
