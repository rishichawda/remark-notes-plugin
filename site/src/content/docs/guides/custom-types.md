---
title: Custom types
description: Add your own note types such as success or bug, with titles, icons, aliases, colors and a matching sanitize schema.
---

Add your own markers, such as `[!success]` or `[!bug]`, with the `types` option. This needs version 3.3.0 or later.

## Declare a type

```javascript
unified().use(remarkNotes, {
  types: {
    success: { aliases: ['done'] },
    bug: { title: 'Known bug', icon: { body: 'M12 3l9 18H3L12 3Z', mark: 'M12 10v4' } },
  },
})
```

In a framework, pass the same object as the plugin's options:

```javascript
remarkPlugins: [[remarkNotes, { types: { success: {} } }]]
```

Then write the marker as you write a built-in one:

```markdown
> [!success]
> The build passed.

> [!done] Shipped
> An alias renders as its type.
```

## What each field does

| Field | What it does | Without it |
|---|---|---|
| `title` | Default title. An inline title wins. | The capitalized name |
| `icon` | `body` and optional `mark`, SVG path data on a 24 by 24 grid | The `note` icon |
| `aliases` | Other markers for the same type | None |

A name or alias uses letters, digits and `_`, in any case. One that is already taken, or is `header`, `icon`, `title` or `content`, stops the plugin with an error. An undeclared marker stays a plain blockquote.

The `titles` and `icons` options cover only the built-in types. Set the title and icon of your own type here.

## Give it colors

A custom type starts gray. Set its palette on the note:

```css
[data-remark-note="success"] {
  --rn-light-rule: #1a7f37;
  --rn-light-text: #116329;
  --rn-dark-rule: #3fb950;
  --rn-dark-text: #7ee787;
}
```

`rule` colors the border and tint, and `text` colors the title and icon. The `eyebrow` watermark of a custom type is the `note` icon, whatever icon you gave it.

## Sanitizing

With `rehype-sanitize`, build the schema from the same list, or the sanitizer removes the type:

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

- [Theming and tokens](../theming/) lists how notes take color.
- [Sanitizing](../sanitizing/) explains the rest of the schema.
