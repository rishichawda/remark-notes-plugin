---
title: Upgrading from 2.x
description: What changes in 3.0 and what to do about each change in your markup, CSS and build.
head:
  - tag: title
    content: Upgrade remark-notes-plugin from 2.x to 3.0
---

Version 3.0 changes the markup and the stylesheet. Check each item against your site.

## Markup

- Notes render as `<aside role="note">`, not `<blockquote>`. CSS that targets `blockquote.remark-note` must target `.remark-note` or `[data-remark-note]`.
- Text after the marker on the same line is the title. In 2.x it was body text.
- `warning` is a new type, so `> [!warning]` is now a note and no longer a plain blockquote. The aliases `caution`, `danger`, `error`, `attention`, `info`, `hint` and `cite` are new too: in 2.x each of them left a plain blockquote.
- A marker directly followed by `-` or `+`, such as `> [!tip]- Title`, is no longer a note. In 2.x it rendered a note whose body started with the sign. The syntax is reserved for folding, so 3.0 leaves the blockquote untouched.
- `important` is purple, and `quote` and `bonus` have new colors. Each type has a new icon.

## CSS

- `--rn-accent` is gone. Use `--rn-rule` for the border, tint and icon, and `--rn-text` for the title. See [Tokens](../../reference/tokens/).
- The stylesheet no longer matches `[class*="remark-note"]`. It selects `data-remark-note` and `data-remark-part`, so `classPrefix` only renames the classes and has no effect on styling.
- All rules sit in `@layer remark-notes` at zero specificity. Your own unlayered rules win regardless of load order, so remove any `!important` you added to beat the old styles.
- Dark mode follows `prefers-color-scheme`, and also `data-theme="dark"` or a `dark` class on any ancestor.

## Build

- `hast-util-sanitize` is a new runtime dependency.
- With `rehype-sanitize`, use `remarkNotesSanitizeSchema` and `injectStyles: false`. See [Sanitizing](../../guides/sanitizing/).
- Astro 7 needs `@astrojs/markdown-remark`. See [Astro](../../frameworks/astro/).

## New options

`titles`, `variant` and `icons` are new. See [Options](../../reference/options/).

## Next steps

- [Changelog](../../reference/changelog/) lists every change in 3.0.0.
- [Get started](../get-started/) installs the new version and wires it into your site.
