import remarkNotesBrowser from 'remark-notes-plugin/browser'
import { createRenderer } from './create-renderer'

export const renderNotes = createRenderer(remarkNotesBrowser)
