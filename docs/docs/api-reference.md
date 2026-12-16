---
title: API Reference
---

<span class="handwritten pageKicker">the reference</span>

# API Reference

## `remarkNotes(options?)`

```typescript
function remarkNotes(options?: RemarkNotesOptions): (tree: Node) => void
```

```typescript
const processor = unified()
  .use(remarkParse)
  .use(remarkNotes, { classPrefix: 'custom' })
  .use(remarkRehype)
  .use(rehypeStringify);

const result = await processor.process('> [!note]\n> This is a note');
```

## `RemarkNotesOptions`

```typescript
interface RemarkNotesOptions {
  classPrefix?: string
  injectStyles?: boolean
  titles?: Partial<Record<ValidNoteType, string>>
  variant?: NoteVariant
  icons?: false | Partial<Record<ValidNoteType, { body: string; mark?: string }>>
}
```

| Option | Type | Default | Description |
|---|---|---|---|
| `classPrefix` | `string` | `''` | Prepended to every generated class name (`remark-note` → `my-remark-note`). The shipped CSS selects data attributes, so the prefix does not affect styling. |
| `injectStyles` | `boolean` | `true` | Inject the core stylesheet as a `<style>` element, once per document. Set `false` to import `remark-notes-plugin/styles.css` yourself. Look stylesheets are never injected. |
| `titles` | `Partial<Record<ValidNoteType, string>>` | `{}` | Default title for each canonical type, for example to localize. An inline title (`> [!tip] Pro tip`) wins. |
| `variant` | `NoteVariant` | none | Sets `data-variant` on each note. `'tint'` is the default look in the core stylesheet. Every other look needs its stylesheet from `remark-notes-plugin/looks/`. |
| `icons` | `false` or per-type `{ body, mark? }` | built in | Replace icons per type, or `false` to leave the icon element out. `body` is the outline and `mark` the optional glyph, both SVG path data on a 24 by 24 grid. |

## `ValidNoteType`

```typescript
type ValidNoteType = 'note' | 'tip' | 'important' | 'warning' | 'quote' | 'bonus'
```

Markers are case-insensitive: `[!NOTE]`, `[!Note]` and `[!note]` all work. These aliases resolve to a canonical type:

| Alias | Type |
|---|---|
| `info` | `note` |
| `hint` | `tip` |
| `caution`, `attention`, `danger`, `error` | `warning` |
| `cite` | `quote` |

The class names, the `data-remark-note` value and the default title always use the canonical type.

## `NoteVariant`

```typescript
type NoteVariant =
  | 'tint' | 'layered' | 'marginalia' | 'eyebrow' | 'band'
  | 'pill' | 'neo' | 'terminal' | 'gradient' | 'glass'
```

See [Looks](./customization#looks).

## `remarkNotesSanitizeSchema`

A `hast-util-sanitize` schema that extends the default one so `rehype-sanitize` keeps the note markup: the `aside`, `svg` and `path` elements, and the `class`, `role`, `data-remark-note`, `data-variant`, `data-remark-part` and icon attributes. Every attribute value is restricted to what the plugin writes. The schema strips `<style>`, so sanitizing sites set `injectStyles: false` and import the stylesheet.

```typescript
import rehypeSanitize from 'rehype-sanitize';
import remarkNotes, { remarkNotesSanitizeSchema } from 'remark-notes-plugin';

unified()
  .use(remarkParse)
  .use(remarkNotes, { injectStyles: false })
  .use(remarkRehype)
  .use(rehypeSanitize, remarkNotesSanitizeSchema)
  .use(rehypeStringify);
```

## Exports

```typescript
// ES Modules
import remarkNotes, { remarkNotesSanitizeSchema } from 'remark-notes-plugin';
import type { RemarkNotesOptions, ValidNoteType, NoteVariant } from 'remark-notes-plugin';
import 'remark-notes-plugin/styles.css';        // when injectStyles is false
import 'remark-notes-plugin/looks/band.css';    // when you use a look other than tint

// CommonJS
const remarkNotes = require('remark-notes-plugin').default;
```

`package.json` export map: `main` → `dist/index.js`, `types` → `dist/index.d.ts`, `./styles.css` → `dist/styles.css`, `./looks/*.css` → `dist/looks/*.css`.

## HTML output structure

```html
<aside class="remark-note remark-note-{type}" role="note" data-remark-note="{type}" data-variant="{variant}">
  <div class="remark-note-header" data-remark-part="header">
    <span class="remark-note-icon" data-remark-part="icon"><svg aria-hidden="true">...</svg></span>
    <span class="remark-note-title" data-remark-part="title">{title}</span>
  </div>
  <div class="remark-note-content" data-remark-part="content"><!-- original markdown content --></div>
</aside>
```

`data-variant` appears only when the `variant` option is set, and the icon is left out when `icons` is `false`. With `classPrefix: 'my'`, every class above gets `my-` prepended; the data attributes do not change.

## Titles

The inline content after the marker, up to the end of the first line, is the title and can contain inline markdown:

```markdown
> [!warning] Breaks **existing** configs
> The body starts on the next line.
```

With no text after the marker the title is `titles[type]`, or the canonical type name. A marker directly followed by `-` or `+` (`[!tip]- Title`) is not transformed: the syntax is reserved for folding.

## TypeScript usage

```typescript
import remarkNotes from 'remark-notes-plugin';
import type { RemarkNotesOptions, ValidNoteType } from 'remark-notes-plugin';

const options: RemarkNotesOptions = {
  classPrefix: 'docs',
  injectStyles: false,
  titles: { tip: 'Astuce' },
};
const noteType: ValidNoteType = 'warning'; // valid
const invalid: ValidNoteType = 'info';     // TypeScript error: 'info' is an alias, not a type
```

## Environment support

Node.js v22+, remark v13+, ESM. Full TypeScript definitions included. The stylesheet uses `@layer`, `color-mix()` and `light-dark()`; `light-dark()` is the newest, so the floor is Chrome and Edge 123, Firefox 120 and Safari 17.5 (from the web-features data). It has been tested in Chrome and in WebKit 26, not in Firefox.

## Error handling

An unknown `[!type]` (for example `[!danger-zone]`) is left as a plain, untransformed blockquote: no error thrown, no warning logged. See [Troubleshooting](./troubleshooting#notes-not-transforming) if this happens unexpectedly.

## MDX compatibility

Works the same in `.mdx` as `.md`: notes and JSX components can be mixed freely:

```mdx
import { SomeComponent } from './components';

> [!note]
> This note works in MDX!

<SomeComponent />
```
