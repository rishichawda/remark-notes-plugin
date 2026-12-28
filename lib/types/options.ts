/**
 * Configuration options for the remark-notes plugin
 * 
 * @module lib/types/options
 */

import type { ValidNoteType } from '../icons-hast.js'

/**
 * Look names accepted by the `variant` option. `'tint'` is the default look in the
 * core stylesheet; every other look ships as an opt-in stylesheet.
 */
export const NOTE_VARIANTS = ['tint', 'layered', 'marginalia', 'eyebrow', 'band', 'pill', 'neo', 'terminal', 'gradient', 'glass'] as const

export type NoteVariant = typeof NOTE_VARIANTS[number]

/** A note type of your own, declared with the `types` option */
export interface CustomNoteType {
    /** Default title; the capitalized type name when missing */
    title?: string
    /** Two SVG path strings on a 24 by 24 grid; the note icon when missing */
    icon?: { body: string; mark?: string }
    /** Other marker names that render as this type */
    aliases?: string[]
}

/**
 * Options for configuring the remark-notes plugin behavior
 * 
 * @example
 * ```typescript
 * import remarkNotes from 'remark-notes-plugin'
 * 
 * // Using default options
 * unified().use(remarkNotes)
 * 
 * // With custom class prefix
 * unified().use(remarkNotes, { classPrefix: 'my-callout' })
 * 
 * // Disable automatic style injection
 * unified().use(remarkNotes, { injectStyles: false })
 * 
 * // Both options
 * unified().use(remarkNotes, { 
 *   classPrefix: 'custom-note',
 *   injectStyles: false 
 * })
 * ```
 */
export interface RemarkNotesOptions {
    /**
     * Your own note types, keyed by marker name
     *
     * A name or alias uses letters, digits and `_`, is case-insensitive and is
     * written lowercase. One that is already taken throws when the plugin is set up.
     *
     * @default {}
     *
     * @example
     * ```typescript
     * { types: { success: { aliases: ['done'] } } }
     * ```
     */
    types?: Record<string, CustomNoteType>

    /**
     * Custom prefix for all generated CSS class names
     * 
     * This prefix is **prepended** to the standard 'remark-note' class names.
     * 
     * **Default (no prefix):**
     * - Container: `remark-note` and `remark-note-{noteType}`
     * - Elements: `remark-note-header`, `remark-note-icon`, etc.
     * 
     * **With prefix (e.g., 'my'):**
     * - Container: `my-remark-note` and `my-remark-note-{noteType}`
     * - Elements: `my-remark-note-header`, `my-remark-note-icon`, etc.
     * 
     * @default '' (empty string - no prefix)
     * 
     * @example
     * ```typescript
     * // No prefix (default)
     * { classPrefix: '' }
     * // Generates: class="remark-note remark-note-tip"
     * 
     * // Custom prefix
     * { classPrefix: 'my' }
     * // Generates: class="my-remark-note my-remark-note-tip"
     * ```
     * 
     * @remarks
     * The shipped CSS uses attribute selectors (e.g., `[class*="remark-note-icon"]`)
     * and will work with any prefix automatically.
     */
    classPrefix?: string

    /**
     * Controls whether the plugin automatically injects styles into the document
     * 
     * When `true` (default), the plugin injects a `<style>` tag containing the note styles
     * directly into the AST. This is convenient for most use cases.
     * 
     * When `false`, styles are not injected and you must manually import the CSS file:
     * `import 'remark-notes-plugin/styles.css'`
     * 
     * Set to `false` when:
     * - Using Server-Side Rendering (SSR) with separate CSS extraction
     * - Building with tools that handle CSS imports separately (Vite, Webpack, etc.)
     * - Providing completely custom styles
     * - You want more control over style loading order
     * 
     * @default true
     * 
     * @example
     * ```typescript
     * // Automatic style injection (default)
     * { injectStyles: true }
     * 
     * // Manual CSS import
     * { injectStyles: false }
     * // Then in your code:
     * // import 'remark-notes-plugin/styles.css'
     * ```
     * 
     * @remarks
     * The CSS file is available at the package export: `remark-notes-plugin/styles.css`
     */
    injectStyles?: boolean

    /**
     * Default title per canonical note type, for localization or house style
     *
     * A note whose marker line has no text after it shows this title, or the capitalized type
     * name when the type is missing here. Aliases use the title of the type they
     * resolve to (`[!hint]` uses the `tip` title). A title written after the marker
     * (`> [!tip] Pro tip`) always wins. Any other key throws when the plugin is set up.
     *
     * @default {}
     *
     * @example
     * ```typescript
     * { titles: { tip: 'Astuce', warning: 'Attention' } }
     * ```
     */
    titles?: Partial<Record<ValidNoteType, string>>

    /**
     * Visual look for every note, written to `data-variant` on the note element
     *
     * `'tint'` is the default look in the core stylesheet. Every other look is an
     * opt-in stylesheet you import yourself (for example
     * `remark-notes-plugin/looks/band.css`); without its stylesheet the attribute
     * has no visual effect. When the option is not set, no attribute is written.
     *
     * @default undefined
     *
     * @example
     * ```typescript
     * { variant: 'band' }
     * ```
     */
    variant?: NoteVariant

    /**
     * Replace or remove the built-in icons
     *
     * An object maps a canonical type to two SVG path strings on a 24 by 24 grid:
     * `body` is the outline (tinted by the stylesheet) and `mark` is the glyph drawn
     * over it (optional). Types you leave out keep their built-in icon. `false`
     * removes every icon. Aliases use the icon of the type they resolve to. Any other
     * key throws when the plugin is set up.
     *
     * @default built-in icons
     *
     * @example
     * ```typescript
     * { icons: { tip: { body: 'M12 3l9 18H3L12 3Z', mark: 'M12 10v4' } } }
     * { icons: false }
     * ```
     */
    icons?: false | Partial<Record<ValidNoteType, { body: string; mark?: string }>>
}
