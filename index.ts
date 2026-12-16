import { visit } from 'unist-util-visit'
import type { Node, Parent } from 'unist'
import type { Blockquote, PhrasingContent, Text } from 'mdast'
import { styles } from './lib/styles.js'
import { createNoteStructure } from './lib/node-structure.js'
import { createIconMap } from './lib/icons-hast.js'
import { resolveNoteType } from './lib/validation.js'
import { takeTitle } from './lib/title.js'
import type { RemarkNotesOptions } from './lib/types/options.js'

// Export types for public API
export type { RemarkNotesOptions, NoteVariant } from './lib/types/options.js'
export { remarkNotesSanitizeSchema } from './lib/sanitize-schema.js'
export type { ValidNoteType } from './lib/icons-hast.js'

export default function remarkNotes(options: RemarkNotesOptions = {}) {
  // Extract options with defaults
  const classPrefix = options.classPrefix ?? ''
  const injectStyles = options.injectStyles ?? true
  const titles = options.titles ?? {}
  const variant = options.variant
  const icons = options.icons === false ? undefined : createIconMap(options.icons)

  return (tree: Node) => {
    // Inject styles at the beginning of every document (once per document) if enabled.
    // The transformer runs per document, so a processor reused across documents
    // (a static site build, for example) still gives each document its styles.
    // Using proper mdast node instead of HTML string for MDX compatibility
    if (injectStyles) {
      const root = tree as Parent
      if (root.children) {
        // Create a proper mdast node that will be transformed to <style> tag
        root.children.unshift({
          type: 'paragraph',
          data: {
            hName: 'style',
            hProperties: {}
          },
          children: [{
            type: 'text',
            value: styles
          }]
        } as any)
      }
    }

    visit(tree, 'blockquote', (node: Blockquote, index, parent) => {
      // Validate we have parent and index for proper node replacement
      if (!parent || index === null || index === undefined) return

      const firstParagraph = node.children[0]
      if (!firstParagraph || firstParagraph.type !== 'paragraph') return

      const firstChild = firstParagraph.children[0]
      if (!firstChild || firstChild.type !== 'text') return

      const textNode = firstChild as Text

      // Match the [!type] marker. A fold sign right after it ([!tip]- or [!tip]+) is
      // reserved for a future fold feature, so those blockquotes stay untouched.
      const match = textNode.value.match(/^\[!(\w+)\](?![-+])/)
      if (!match) return

      // Resolve aliases to the canonical type; skip transformation if unknown (graceful degradation)
      const noteType = resolveNoteType(match[1])
      if (!noteType) return

      // Clone children to preserve original markdown structure
      const children = [...node.children]

      // Take the marker and the inline title off the first paragraph; the rest is body
      const titleNodes = takeTitle(firstParagraph, match[0].length)
      if (firstParagraph.children.length === 0) {
        children.shift()
      }

      // No inline title: use the configured default for the type, else the type name
      const title: PhrasingContent[] = titleNodes.length > 0
        ? titleNodes
        : [{ type: 'text', value: titles[noteType] || noteType }]

      // Create the note structure using proper mdast nodes (with hast-converted SVG icons)
      const noteContainer = createNoteStructure({ noteType, title, children, classPrefix, variant, icon: icons?.[noteType] });

      // Replace the blockquote with the container
      (parent as Parent).children[index] = noteContainer;
    })
  }
}
