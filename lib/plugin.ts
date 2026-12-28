import { visit } from 'unist-util-visit'
import type { Node, Parent } from 'unist'
import type { Blockquote, PhrasingContent, Text } from 'mdast'
import { createNoteStructure } from './node-structure.js'
import { createIcon, createIconMap, type ValidNoteType } from './icons-hast.js'
import { checkTypeKeys, resolveTypes } from './validation.js'
import { takeTitle, takeControls, rendersSomething } from './title.js'
import type { Element } from 'hast'
import { NOTE_VARIANTS, type RemarkNotesOptions } from './types/options.js'

/**
 * Whether the processor reads MDX. Asked per document, because the MDX plugin can be added
 * after this one. Without a processor (the plugin called by hand) the answer is no.
 */
function isMdx(processor: any): boolean {
  const extensions = processor?.data?.().fromMarkdownExtensions ?? []
  return extensions.flat(Infinity).some((extension: any) => extension.enter?.mdxJsxFlowTag)
}

/**
 * Build the plugin around a stylesheet. Pass `undefined` for an entry that never injects
 * styles (the browser entry), whatever `injectStyles` says.
 */
export function createRemarkNotes(styles: string | undefined) {
  return function remarkNotes(this: unknown, options: RemarkNotesOptions = {}) {
    const processor = this
    // Extract options with defaults
    const classPrefix = options.classPrefix ?? ''
    const injectStyles = options.injectStyles ?? true
    const titles = options.titles ?? {}
    const variant = options.variant
    // A typo would otherwise render the default look with no sign of why
    if (variant !== undefined && !(NOTE_VARIANTS as readonly string[]).includes(variant)) {
      throw new Error(`remark-notes: unknown variant "${variant}". Use one of: ${NOTE_VARIANTS.join(', ')}`)
    }
    checkTypeKeys('titles', titles)
    checkTypeKeys('icons', options.icons || {})
    const { custom, resolve } = resolveTypes(options.types)
    const icons: Record<string, Element> | undefined = options.icons === false ? undefined : createIconMap(options.icons)
    if (icons) {
      // A custom type without its own icon takes the note icon
      for (const [type, { icon }] of custom) icons[type] = icon ? createIcon(icon) : icons.note
    }

    return (tree: Node) => {
      const mdx = isMdx(processor)

      // Inject styles at the beginning of every document (once per document) if enabled.
      // The transformer runs per document, so a processor reused across documents
      // (a static site build, for example) still gives each document its styles.
      // Using proper mdast node instead of HTML string for MDX compatibility
      if (injectStyles && styles !== undefined) {
        const root = tree as Parent
        if (root.children) {
          // Create a proper mdast node that will be transformed to <style> tag
          root.children.unshift({
            type: 'paragraph',
            data: {
              hName: 'style',
              hProperties: {},
              // Output only, not a text node of the document: a later plugin that rewrites text
              // (typographic dashes) would turn the `--` of every custom property into a dash
              hChildren: [{ type: 'text', value: styles }]
            },
            children: []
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

        // Match the [!type] marker and an optional fold sign: - starts closed, + starts open.
        // A doubled sign ([!tip]--) is not a marker, so that blockquote stays untouched.
        const match = textNode.value.match(/^\[!(\w+)\]([-+])?(?![-+])/)
        if (!match) return

        // Resolve aliases to the canonical type; skip transformation if unknown (graceful degradation)
        const noteType = resolve(match[1])
        if (!noteType) return

        // Keep the same array: the walk goes on inside this blockquote, so a note written
        // directly in it is converted in the list the new element holds.
        const children = node.children

        // Take the marker and the inline title off the first paragraph; the rest is body
        const titleNodes = takeTitle(firstParagraph, match[0].length)
        if (firstParagraph.children.length === 0) {
          children.shift()
        }

        // No inline title: use the configured default for the type, else the capitalized type name
        const definition = custom.get(noteType)
        const fallback = definition ? definition.title : titles[noteType as ValidNoteType]
        const title: PhrasingContent[] = titleNodes.length > 0
          ? titleNodes
          : [{ type: 'text', value: fallback || noteType[0].toUpperCase() + noteType.slice(1) }]

        const hasBody = children.some(rendersSomething)

        // A fold sign on a note with no body has nothing to hide
        const fold = match[2] && hasBody ? (match[2] === '-' ? 'closed' : 'open') : undefined

        // A link inside <summary> would be a control inside a control. A footnote reference
        // taken out of the title moves to the start of the body, so its footnote stays.
        const safe = fold ? takeControls(title) : { title, footnotes: [] }
        if (safe.footnotes.length > 0) {
          children.unshift({ type: 'paragraph', children: safe.footnotes })
        }

        // Create the note structure using proper mdast nodes (with hast-converted SVG icons)
        const noteContainer = createNoteStructure({
          noteType,
          title: safe.title,
          children,
          classPrefix,
          variant,
          icon: icons?.[noteType],
          fold,
          hasBody,
          mdx
        });

        // Replace the blockquote with the container
        (parent as Parent).children[index] = noteContainer;
      })
    }
  }
}
