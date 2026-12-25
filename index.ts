import { styles } from './lib/styles.js'
import { createRemarkNotes } from './lib/plugin.js'

// Export types for public API
export type { RemarkNotesOptions, NoteVariant, CustomNoteType } from './lib/types/options.js'
export { remarkNotesSanitizeSchema, createRemarkNotesSanitizeSchema } from './lib/sanitize-schema.js'
export type { ValidNoteType } from './lib/icons-hast.js'

export default createRemarkNotes(styles)
