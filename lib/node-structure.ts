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
import type { Element } from 'hast'

/**
 * What a note needs to be built
 */
export interface NoteStructureInput {
  /** Canonical note type: built-in or declared with `types` */
  noteType: string
  /** Inline nodes shown as the note title */
  title: PhrasingContent[]
  /** Content nodes (markdown) to include in the note */
  children: Node[]
  /** Prefix prepended to every class name (default: none) */
  classPrefix?: string
  /** Optional look name written to `data-variant` */
  variant?: string
  /** Icon element; omit to render the note without an icon */
  icon?: Element
  /** Set for a note that folds: the header becomes the `<summary>` of a `<details>` */
  fold?: 'closed' | 'open'
  /** False when the body renders nothing: no content element is written */
  hasBody?: boolean
  /** True in MDX: the fold elements are written as JSX */
  mdx?: boolean
}

/**
 * Creates a properly structured mdast node for a note callout
 *
 * The structure uses standard mdast node types (paragraph, text) with data hints
 * (hName, hProperties) to tell remark-rehype how to transform them into the
 * desired HTML structure without requiring manual handlers.
 *
 * The SVG icon is embedded as a hast node using the data.hChildren property for direct transformation.
 *
 * @returns A mdast node that will be transformed to the note HTML structure
 */
export function createNoteStructure({
  noteType,
  title,
  children,
  classPrefix = '',
  variant,
  icon,
  fold,
  hasBody = true,
  mdx = false
}: NoteStructureInput): any {
  // Build class names: prefix is prepended to standard 'remark-note' names
  // Default: 'remark-note-icon', With prefix 'my': 'my-remark-note-icon'
  const baseClass = classPrefix ? `${classPrefix}-remark-note` : 'remark-note'
  const makeClass = (suffix: string) => classPrefix ? `${classPrefix}-remark-note-${suffix}` : `remark-note-${suffix}`
  // Create icon span with embedded hast node (only when there is an icon)
  // Using data.hChildren tells remark-rehype to use this hast node directly
  const iconNode: any = icon && {
    type: 'paragraph',
    data: {
      hName: 'span',
      hProperties: {
        className: [makeClass('icon')],
        dataRemarkPart: 'icon'
      },
      hChildren: [icon]  // Embed hast node directly
    },
    // mdast paragraphs always have children; walkers such as remark-unwrap-images read children.length
    children: []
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
      hName: fold ? 'summary' : 'div',
      hProperties: {
        className: [makeClass('header')],
        dataRemarkPart: 'header'
      }
    },
    children: iconNode ? [iconNode, titleNode] : [titleNode]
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

  // Without a body, its nodes stay in the tree (definitions must still resolve) but get no wrapper
  const parts = hasBody ? [headerNode, contentNode] : [headerNode, ...children]
  let body = parts
  if (fold && mdx) {
    body = [explicitJsx('details', fold === 'open' ? { open: null } : {}, [
      explicitJsx('summary', { className: makeClass('header'), 'data-remark-part': 'header' }, headerNode.children),
      contentNode
    ])]
  } else if (fold) {
    body = [{ type: 'paragraph', data: { hName: 'details', hProperties: fold === 'open' ? { open: true } : {} }, children: parts }]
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
    children: body
  }

  return noteContainer
}

/**
 * An element MDX leaves as written. MDX hands markdown elements to the component map of the
 * site, where docs themes replace `details` with a box of their own.
 */
function explicitJsx(name: string, attributes: Record<string, string | null>, children: any[]): any {
  return {
    type: 'mdxJsxFlowElement',
    name,
    attributes: Object.entries(attributes).map(([key, value]) => ({ type: 'mdxJsxAttribute', name: key, value })),
    children,
    data: { _mdxExplicitJsx: true }
  }
}
