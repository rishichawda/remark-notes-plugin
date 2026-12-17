---
title: Quickstart
description: Turn a markdown string into HTML with a note in it, using unified.
---

Turn a markdown string into HTML that contains a note, using unified. You need Node.js 22 or later and a project that runs ES modules (a `.mjs` file, or `"type": "module"` in `package.json`).

## Install the packages

Install the plugin and the unified pieces it runs between:

```bash
npm install unified remark-parse remark-rehype rehype-stringify remark-notes-plugin
```

## Run the plugin

Save this as `notes.mjs` and run `node notes.mjs`:

```javascript
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import remarkNotes from 'remark-notes-plugin'

const file = await unified()
  .use(remarkParse)
  .use(remarkNotes)
  .use(remarkRehype)
  .use(rehypeStringify)
  .process('> [!note]\n> This is a note.')

console.log(String(file))
```

> [!important] Order matters
> `remarkNotes` must run after `remarkParse` and before `remarkRehype`.

## Read the output

The output starts with a `<style>` element holding the default stylesheet, followed by the note:

```html
<aside class="remark-note remark-note-note" role="note" data-remark-note="note">
  <div class="remark-note-header" data-remark-part="header">
    <span class="remark-note-icon" data-remark-part="icon"><svg>…</svg></span>
    <span class="remark-note-title" data-remark-part="title">note</span>
  </div>
  <div class="remark-note-content" data-remark-part="content">
    <p>This is a note.</p>
  </div>
</aside>
```

The `<style>` element is added once per document. To load the stylesheet yourself, see [Sanitizing](../../guides/sanitizing/).

## Note types

| Type | Use it for | Aliases |
|---|---|---|
| `note` | General information | `info` |
| `tip` | Suggestions and best practices | `hint` |
| `important` | Information the reader must not miss | |
| `warning` | Risks and breaking behavior | `caution`, `attention`, `danger`, `error` |
| `quote` | Quotations and references | `cite` |
| `bonus` | Optional extra material | |

Markers are case-insensitive. An unknown marker leaves the blockquote untouched, with no error. So does a marker directly followed by `-` or `+` (`[!tip]-`), which is reserved for folding.

## Titles

The text after the marker on the same line is the title. It can contain inline markdown:

```markdown
> [!warning] Breaks **existing** configs
> The body starts on the next line.
```

Without one, the title is the canonical type name: `[!caution]` shows `warning`. Set your own defaults, for example to translate them, with the `titles` option. See [Titles and icons](../../guides/titles-and-icons/).

## Pick a look

Set `variant` to one of the ten looks and import its stylesheet. See [Choosing a look](../../guides/choosing-a-look/) and [Theming and tokens](../../guides/theming/).

## Next steps

- [Frameworks](../frameworks/) wires the plugin into Astro, Docusaurus, Next.js and Eleventy.
- [Theming and tokens](../../guides/theming/) changes colors and picks a look.
