---
title: Options
description: Every option of remarkNotes, its type and default, plus the exported types and sanitizer schema.
head:
  - tag: title
    content: remark-notes-plugin options and exports reference
---

Every option of the plugin, with its type and default, and the types and schema the package exports.

```typescript
import remarkNotes from 'remark-notes-plugin'

unified().use(remarkNotes, {
  classPrefix: 'docs',
  injectStyles: false,
  titles: { tip: 'Astuce', warning: 'Attention' },
  variant: 'band',
  icons: { tip: { body: 'M…', mark: 'M…' } },
})
```

| Option | Type | Default | What it does |
|---|---|---|---|
| `classPrefix` | `string` | `''` | Prepended to every generated class name (`remark-note` becomes `docs-remark-note`). The shipped CSS selects data attributes, so the prefix does not affect styling. |
| `injectStyles` | `boolean` | `true` | Inject the core stylesheet as a `<style>` element, once per document. Set `false` to import `remark-notes-plugin/styles.css` yourself. Look stylesheets are never injected. |
| `titles` | `Partial<Record<ValidNoteType, string>>` | `{}` | Default title for each canonical type. An inline title wins. Any other key throws. See [Titles and icons](../../guides/titles-and-icons/). |
| `variant` | `NoteVariant` | none | Sets `data-variant` on each note. `'tint'` is the default look in the core stylesheet. Every other look needs its stylesheet from `remark-notes-plugin/looks/`. With no value, no attribute is written. Any other string throws. |
| `icons` | `false` or `Partial<Record<ValidNoteType, { body: string; mark?: string }>>` | built in | Replace icons per type, or `false` to leave the icon element out. `body` is the outline and `mark` the optional glyph, both SVG path data on a 24 by 24 grid. Any other key throws. |
| `types` | `Record<string, CustomNoteType>` | `{}` | Your own note types, keyed by marker name. See [Titles and icons](../../guides/custom-types/). |

## Types

```typescript
type ValidNoteType = 'note' | 'tip' | 'important' | 'warning' | 'caution' | 'quote' | 'bonus'

interface CustomNoteType {
  title?: string
  icon?: { body: string; mark?: string }
  aliases?: string[]
}

type NoteVariant =
  | 'tint' | 'layered' | 'marginalia' | 'eyebrow' | 'band'
  | 'pill' | 'neo' | 'terminal' | 'gradient' | 'glass'
```

Markers are case-insensitive. These aliases resolve to a canonical type, and the class names, the `data-remark-note` value and the default title use the canonical type:

| Alias | Type |
|---|---|
| `info` | `note` |
| `hint` | `tip` |
| `attention`, `danger`, `error` | `warning` |
| `cite` | `quote` |

## Exports

| Export | Entry | What it is |
|---|---|---|
| default | `remark-notes-plugin` | The plugin. Injects the core stylesheet. |
| default | `remark-notes-plugin/browser` | The same plugin without style injection and without Node built-ins. |
| stylesheet | `remark-notes-plugin/styles.css` | The core stylesheet, for when you set `injectStyles: false`. |
| stylesheet | `remark-notes-plugin/looks/<name>.css` | One opt-in look: `layered`, `marginalia`, `eyebrow`, `band`, `pill`, `neo`, `terminal`, `gradient` or `glass`. |
| `remarkNotesSanitizeSchema` | both | A `rehype-sanitize` schema. See [Sanitizing](../../guides/sanitizing/). |
| `createRemarkNotesSanitizeSchema` | both | Builds that schema for your `types`. |
| `RemarkNotesOptions`, `CustomNoteType`, `NoteVariant`, `ValidNoteType` | both | Types. |

## Related

- [Titles and icons](../../guides/titles-and-icons/) shows `titles` and `icons` at work.
- [Choosing a look](../../guides/choosing-a-look/) explains `variant`.
- [Sanitizing](../../guides/sanitizing/) explains `injectStyles: false` and the exported schema.
