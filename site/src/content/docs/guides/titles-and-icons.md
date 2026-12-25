---
title: Titles and icons
description: Write inline titles, set default titles per type for translation, and replace or remove the icons.
---

Control the text and the icon at the top of a note: write a title inline, change the default titles (for translation, say), or replace or remove the icons.

## Inline titles

The text after the marker on the same line is the title:

```markdown
> [!tip] Pro tip
> Body text.
```

The title can contain inline markdown such as `**bold**`, code and links. The rest of the first paragraph and every later block stay in the body. A marker with only spaces after it has no title, so the default title shows.

> [!note] A title needs a line end
> The title ends at the first line break in the paragraph. Text on the next line is body text.

## Default titles

A note with no inline title shows the canonical type name, capitalized. An alias shows the name of the type it resolves to, so `[!caution]` shows `Warning`. Use `titles` to change the defaults, for example to translate them:

```javascript
unified().use(remarkNotes, {
  titles: { tip: 'Astuce', warning: 'Attention' },
})
```

Types you leave out keep the capitalized type name. Aliases use the title of their type: `[!hint]` uses the `tip` title. An inline title always wins.

## Your own types

`types` adds markers beyond the six built-in ones:

```javascript
unified().use(remarkNotes, {
  types: {
    success: { title: 'It worked', aliases: ['done'] },
    bug: { icon: { body: 'M12 3l9 18H3L12 3Z', mark: 'M12 10v4' } },
  },
})
```

A name or alias uses letters, digits and `_`, in any case. One that is already taken, or is `header`, `icon`, `title` or `content`, stops the plugin with an error.

Set the title and icon of a custom type here: the `titles` and `icons` options cover only the built-in types. Without a `title` the note shows the capitalized name, and without an `icon` it uses the `note` icon. A custom type is gray until you [give it colors](../theming/#colors-for-your-own-types). An undeclared marker stays a plain blockquote.

## Replace icons

`icons` maps a canonical type to two SVG path strings on a 24 by 24 grid. `body` is the outline, tinted by the stylesheet. `mark` is the glyph drawn over it and is optional.

```javascript
unified().use(remarkNotes, {
  icons: { tip: { body: 'M12 3l9 18H3L12 3Z', mark: 'M12 10v4' } },
})
```

Types you leave out keep their built-in icon. Stroke width, caps, joins and the body tint come from the `--rn-icon-*` tokens, not from the paths. See [Tokens](../../reference/tokens/).

## Remove icons

```javascript
unified().use(remarkNotes, { icons: false })
```

The icon element is left out of every note.

## Next steps

- [Options](../../reference/options/) has the full type of `titles` and `icons`.
- [Accessibility](../accessibility/) explains why the title carries the meaning.
