import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeSanitize from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'
import type { Node } from 'unist'
import { remarkNotesSanitizeSchema } from 'remark-notes-plugin/browser'
import type { RemarkNotesOptions } from 'remark-notes-plugin/browser'

type NotesPlugin = (options?: RemarkNotesOptions) => (tree: Node) => void

/**
 * Builds a markdown-to-HTML function around one copy of the plugin, so the build
 * (root entry) and the browser (browser entry) share the same pipeline.
 *
 * The pipeline never sets `allowDangerousHtml`, so raw HTML in the input is dropped,
 * not passed through, and the plugin's sanitize schema drops unsafe URLs such as `javascript:`. `injectStyles` is always false: the site loads the stylesheets
 * itself, and a style element in the output would apply to the whole page.
 */
export function createRenderer(plugin: NotesPlugin) {
  return async function renderNotes(markdown: string, options: RemarkNotesOptions = {}): Promise<string> {
    const file = await unified()
      .use(remarkParse)
      .use(plugin, { ...options, injectStyles: false })
      .use(remarkRehype)
      .use(rehypeSanitize, remarkNotesSanitizeSchema)
      .use(rehypeStringify)
      .process(markdown)
    return String(file)
  }
}
