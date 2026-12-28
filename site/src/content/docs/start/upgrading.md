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

## Upgrading to 3.2

Notes now take the text size of the page. Before 3.2 each look had its own pixel size, between 13.5px and 16.5px. On a page with 16px text most notes grow by 1px, and `quote` notes now match the other types. For the previous default size on such a page, set `--rn-font-size: 0.9375rem`. See [Theming](../../guides/theming/).

## Upgrading to 4.0

- `[!caution]` is its own red type. Before 4.0 it was an alias of `warning`. Its `data-remark-note` value, class name and default title change from `warning` to `caution`. Write `[!warning]` where you want the old look, and add `caution` to any CSS or `titles` entry that expected it.
- A `-` or `+` after the marker now [folds](../../guides/folding/) the note. In 3.x the blockquote stayed as written.
- A `types` entry named `caution` now throws, because the name is taken. Rename or remove it.
- An unknown `variant` now throws. In 3.x it rendered the default look.
- An unknown key in `titles` or `icons` now throws. In 3.x it was ignored. Use the type name in place of an alias, and set the title and icon of your own types in [`types`](../../guides/custom-types/).
- The package declares Node.js 22 or later in `engines`. Some package managers refuse to install it on an older Node.js.
- A note with no body has no `data-remark-part="content"` element. CSS or scripts that expect one on every note need a check.

## Next steps

- [Changelog](../../reference/changelog/) lists every change in 3.0.0.
- [Get started](../get-started/) installs the new version and wires it into your site.
