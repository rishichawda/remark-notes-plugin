---
title: Introduction
description: What remark notes does, the seven note types, and where to go next.
head:
  - tag: title
    content: remark notes, styled note callouts from markdown blockquotes
---

remark notes (the package is `remark-notes-plugin`) is a remark plugin that turns a markdown blockquote with a marker into a styled, accessible note.

Write the marker on the first line of a blockquote:

```markdown
> [!tip] Pro tip
> Text after the marker becomes the title.
```

The plugin renders it as this note:

> [!tip] Pro tip
> This note on the page was made by the plugin from the markdown above.

The plugin writes an `<aside role="note">` with a header (icon and title) and a content area. The default stylesheet gives it light and dark colors. Nine more looks ship as opt-in stylesheets.

## What you get

- Seven note types: `note`, `tip`, `important`, `warning`, `caution`, `quote` and `bonus`, with aliases such as `info`, `hint` and `danger`, plus [types of your own](../../guides/custom-types/).
- [Folding notes](../../guides/folding/) with `[!tip]-` or `[!tip]+`, with no script.
- An inline title: the text after the marker on the same line.
- Ten looks, set with the `variant` option. See [Choosing a look](../../guides/choosing-a-look/).
- Light and dark colors that follow the OS preference or your site's theme hook.
- CSS custom properties for theming, in a cascade layer at zero specificity so your own rules win.
- A sanitizer schema for sites that run `rehype-sanitize`.
- A browser-safe entry, `remark-notes-plugin/browser`, that never injects styles.

## Next steps

1. [Get started](../get-started/): install the package and pick your framework.
2. Coming from 2.x? Read [Upgrading](../upgrading/).
