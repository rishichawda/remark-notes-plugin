import remarkNotes from 'remark-notes-plugin'
import { createRenderer } from './create-renderer'

export const renderNotes = createRenderer(remarkNotes)
