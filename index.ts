import { visit } from 'unist-util-visit'
import type { Node, Parent } from 'unist'
import type { Blockquote, Paragraph, Text } from 'mdast'
import { styles } from './lib/styles.js'
import { createNoteStructure } from './lib/node-structure.js'
import { resolveNoteType } from './lib/validation.js'
import type { RemarkNotesOptions } from './lib/types/options.js'

// Export types for public API
export type { RemarkNotesOptions } from './lib/types/options.js'
export type { ValidNoteType } from './lib/icons-hast.js'

export default function remarkNotes(options: RemarkNotesOptions = {}) {
  // Extract options with defaults
  const classPrefix = options.classPrefix ?? ''
  const injectStyles = options.injectStyles ?? true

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

      // Process the first paragraph to remove the note marker
      if (children.length > 0 && children[0].type === 'paragraph') {
        const firstPara = children[0] as Paragraph
        const firstTextNode = firstPara.children[0] as Text

        if (firstTextNode && firstTextNode.type === 'text') {
          // Remove the [!type] marker and any trailing whitespace
          firstTextNode.value = firstTextNode.value.replace(/^\[!\w+\]\s*/, '')

          if (firstTextNode.value === '') {
            // Marker line is now empty: drop the empty text node and the hard
            // line break that follows it ("[!note]" plus two trailing spaces)
            firstPara.children.shift()
            if (firstPara.children[0]?.type === 'break') {
              firstPara.children.shift()
            }

            // If the paragraph has nothing left, remove it
            if (firstPara.children.length === 0) {
              children.shift()
            }
          }
        }
      }

      // Create the note structure using proper mdast nodes (with hast-converted SVG icons)
      const noteContainer = createNoteStructure(noteType, children, classPrefix);

      // Replace the blockquote with the container
      (parent as Parent).children[index] = noteContainer;
    })
  }
}
