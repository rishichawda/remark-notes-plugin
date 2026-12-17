---
title: Changelog
description: What changed in remark-notes-plugin 3.0.0, which is not released yet.
---

Every change to remark-notes-plugin, newest first. Version 3.0.0 is not released yet.

## 3.0.0 (not released)

Breaking changes. See [Upgrading from 2.x](../../start/upgrading/) for what to do about each.

- Notes render as `<aside role="note">` instead of `<blockquote>`.
- Text after the marker on the same line is the title, not body text.
- A marker directly followed by `-` or `+` (`[!tip]-`) is no longer a note. It is reserved for folding, and the blockquote is left untouched.
- `warning` is a new type. `important` is purple instead of amber. `quote` and `bonus` have new colors and every type has a new icon.
- The stylesheet ships in `@layer remark-notes` at zero specificity, with `--rn-*` custom properties. `--rn-accent` is gone, replaced by `--rn-rule` and `--rn-text` and the per-type tokens.
- The stylesheet selects `data-remark-note` and `data-remark-part`, not class names, so `classPrefix` only renames the classes.
- Dark mode follows `prefers-color-scheme`, and `data-theme` or a `dark` class on any ancestor.
- `hast-util-sanitize` is a new runtime dependency.

Added:

- Inline titles: `> [!tip] Pro tip`.
- Aliases: `info`, `hint`, `caution`, `attention`, `danger`, `error` and `cite`. In 2.x these markers left a plain blockquote.
- The `titles`, `variant` and `icons` options.
- Ten looks: `tint` in the core stylesheet and nine opt-in stylesheets under `remark-notes-plugin/looks/`.
- `remarkNotesSanitizeSchema`, for use with `rehype-sanitize`.
- The `remark-notes-plugin/browser` entry.
- Forced-colors and print rules.

Fixed:

- The injected stylesheet could read as the text `undefined` when a loader such as jiti wrapped the module.
- The core stylesheet is now injected into every document. A processor reused across documents used to inject it into the first only.

## Related

- [Upgrading from 2.x](../../start/upgrading/) says what to do about each breaking change.
- [Options](../options/) lists the options added in 3.0.0.
