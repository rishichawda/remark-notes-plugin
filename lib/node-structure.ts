/**
 * Creates the mdast node structure for a note callout
 * 
 * This module handles the creation of proper mdast nodes with transformation hints
 * that tell remark-rehype how to convert them to the appropriate HTML structure.
 * 
 * @module lib/create-note-structure
 */

import type { Node } from 'unist'
import type { PhrasingContent } from 'mdast'
import { ICON_HAST_MAP, ValidNoteType } from './icons-hast.js'

/**
 * Creates a properly structured mdast node for a note callout
 * 
 * The structure uses standard mdast node types (paragraph, text) with data hints
 * (hName, hProperties) to tell remark-rehype how to transform them into the
 * desired HTML structure without requiring manual handlers.
 * 
 * SVG icons are embedded as hast nodes using data.hast property for direct transformation.
 * 
 * @param noteType - The type of note (note, tip, important, etc.)
 * @param title - The inline nodes shown as the note title
 * @param children - The content nodes (markdown) to include in the note
 * @param classPrefix - The prefix for all CSS class names (default: 'remark-note')
 * @param variant - Optional look name written to `data-variant`
 * @returns A mdast node that will be transformed to the note HTML structure
 */
export function createNoteStructure(
  noteType: ValidNoteType,
  title: PhrasingContent[],
  children: Node[],
  classPrefix: string = '',
  variant?: string
): any {
  // Build class names: prefix is prepended to standard 'remark-note' names
  // Default: 'remark-note-icon', With prefix 'my': 'my-remark-note-icon'
  const baseClass = classPrefix ? `${classPrefix}-remark-note` : 'remark-note'
  const makeClass = (suffix: string) => classPrefix ? `${classPrefix}-remark-note-${suffix}` : `remark-note-${suffix}`
  // Get the hast representation of the icon
  const iconHast = ICON_HAST_MAP[noteType]

  // Create icon span with embedded hast node
  // Using data.hast tells remark-rehype to use this hast node directly
  const iconNode: any = {
    type: 'paragraph',
    data: {
      hName: 'span',
      hProperties: {
        className: [makeClass('icon')],
        dataRemarkPart: 'icon'
      },
      hChildren: [iconHast]  // Embed hast node directly
    },
  }

  // Create title span
  const titleNode: any = {
    type: 'paragraph',
    data: {
      hName: 'span',
      hProperties: {
        className: [makeClass('title')],
        dataRemarkPart: 'title'
      }
    },
    children: title
  }

  // Create header div
  const headerNode: any = {
    type: 'paragraph',
    data: {
      hName: 'div',
      hProperties: {
        className: [makeClass('header')],
        dataRemarkPart: 'header'
      }
    },
    children: [iconNode, titleNode]
  }

  // Create content wrapper div
  const contentNode: any = {
    type: 'paragraph',
    data: {
      hName: 'div',
      hProperties: {
        className: [makeClass('content')],
        dataRemarkPart: 'content'
      }
    },
    children: children
  }

  // Build the structure: wrap everything in an <aside role="note"> container.
  // The shipped CSS selects the data attributes, so class names (and classPrefix)
  // never affect styling. data-variant is written only when a variant is requested.
  const noteContainer: any = {
    type: 'paragraph', // Use a standard mdast type
    data: {
      hName: 'aside',
      hProperties: {
        className: [baseClass, makeClass(noteType)],
        role: 'note',
        dataRemarkNote: noteType,
        ...(variant ? { dataVariant: variant } : {})
      }
    },
    children: [headerNode, contentNode]
  }

  return noteContainer
}
