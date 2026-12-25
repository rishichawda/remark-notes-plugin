/**
 * Splits the `[!type]` marker and the inline title off the first paragraph of a note
 *
 * @module lib/title
 */

import type { Paragraph, PhrasingContent, Text } from 'mdast'

/**
 * Removes the marker and the title from a paragraph and returns the title nodes
 *
 * The title is the inline content after the marker up to the first line end: a
 * newline inside a text node, or a hard `break` node. Everything after that stays
 * in the paragraph as body. The title may contain inline markdown (emphasis, code,
 * links), so it is a list of phrasing nodes, not a string. An empty list means the
 * marker line had no title text.
 *
 * Mutates `paragraph.children`.
 *
 * @param paragraph - The first paragraph of the blockquote; its first child must be the text node that holds the marker
 * @param markerLength - Length of the `[!type]` marker at the start of that text node
 * @returns The title nodes, possibly empty
 */
export function takeTitle(paragraph: Paragraph, markerLength: number): PhrasingContent[] {
  const [first, ...rest] = paragraph.children as [Text, ...PhrasingContent[]]
  const nodes: PhrasingContent[] = [
    { ...first, value: first.value.slice(markerLength).replace(/^[ \t]+/, '') },
    ...rest
  ]

  let title: PhrasingContent[] = nodes
  let body: PhrasingContent[] = []

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]

    if (node.type === 'break') {
      title = nodes.slice(0, i)
      body = nodes.slice(i + 1)
      break
    }

    if (node.type === 'text') {
      const newline = node.value.indexOf('\n')
      if (newline !== -1) {
        title = [...nodes.slice(0, i), { ...node, value: node.value.slice(0, newline) }]
        body = [{ ...node, value: node.value.slice(newline + 1) }, ...nodes.slice(i + 1)]
        break
      }
    }
  }

  paragraph.children = withoutEmptyText(body)

  const last = title[title.length - 1]
  if (last?.type === 'text') {
    title = [...title.slice(0, -1), { ...last, value: last.value.trimEnd() }]
  }
  return withoutEmptyText(title)
}

function withoutEmptyText(nodes: PhrasingContent[]): PhrasingContent[] {
  return nodes.filter((node) => node.type !== 'text' || node.value !== '')
}

/**
 * Replaces every link in a title with its text, raw `<a>` tags included
 */
export function withoutLinks(nodes: PhrasingContent[]): PhrasingContent[] {
  return nodes.flatMap((node): PhrasingContent[] => {
    if (node.type === 'link' || node.type === 'linkReference') return withoutLinks(node.children)
    if (node.type === 'html' && /^<\/?a[\s/>]/i.test(node.value)) return []
    if ('children' in node) return [{ ...node, children: withoutLinks(node.children as PhrasingContent[]) } as PhrasingContent]
    return [node]
  })
}
