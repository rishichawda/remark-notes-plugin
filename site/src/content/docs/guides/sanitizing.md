---
title: Sanitizing
description: Run rehype-sanitize after the plugin with the exported schema, and import the stylesheet instead of injecting it.
---

`rehype-sanitize` with its default schema removes the note markup and leaves the injected CSS as visible text. The fix is the exported schema, with style injection turned off and the stylesheet imported instead.

Set the pipeline up like this:

```javascript
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeSanitize from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'
import remarkNotes, { remarkNotesSanitizeSchema } from 'remark-notes-plugin'

const processor = unified()
  .use(remarkParse)
  .use(remarkNotes, { injectStyles: false })
  .use(remarkRehype)
  .use(rehypeSanitize, remarkNotesSanitizeSchema)
  .use(rehypeStringify)
```

Then load `remark-notes-plugin/styles.css` (and a look, if you use one) through your page or bundler.

## What the schema allows

`remarkNotesSanitizeSchema` extends the `hast-util-sanitize` default schema with exactly what the plugin writes:

- The tags `aside`, `svg` and `path`.
- On `aside`: `className`, `role="note"`, `data-remark-note` (the six types and yours) and `data-variant` (the ten looks).
- On `div` and `span`: `className` and `data-remark-part` (`header`, `icon`, `title`, `content`).
- On `svg`: `viewBox="0 0 24 24"`, `aria-hidden="true"` and `focusable="false"`. On `path`: `d`, limited to path-data characters.

The default schema's URL rules still apply: `[x](javascript:alert(1))` becomes `<a>x</a>`, with no `href`. Without `rehype-sanitize`, `remark-rehype` keeps the `javascript:` link.

Every attribute value is restricted to what the plugin can write, so author-written markup stays as locked down as before.

> [!warning] The schema removes `<style>`
> The schema adds `style` to the stripped elements, which removes the element and its text. An author-written `<style>` in untrusted markdown would otherwise be a CSS injection. This is why a sanitizing pipeline sets `injectStyles: false`.

## Your own types

With the `types` option, build the schema from the same list, or the sanitizer removes their `data-remark-note` value:

```javascript
import remarkNotes, { createRemarkNotesSanitizeSchema } from 'remark-notes-plugin'

const types = { success: {} }

const processor = unified()
  .use(remarkParse)
  .use(remarkNotes, { types, injectStyles: false })
  .use(remarkRehype)
  .use(rehypeSanitize, createRemarkNotesSanitizeSchema({ types }))
  .use(rehypeStringify)
```

## Next steps

- [Options](../../reference/options/) lists `injectStyles` and every other option.
- [Theming and tokens](../theming/) covers loading the stylesheet and a look.
