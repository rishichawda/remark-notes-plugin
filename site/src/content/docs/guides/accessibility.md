---
title: Accessibility
description: How a note exposes itself to assistive technology, with the note role, the hidden icon, text contrast, forced colors, print and reduced motion.
---

A note says what it is through its markup, not through color alone. This page covers the role, the contrast ratios and how a note behaves in forced colors, print and reduced-motion modes.

## Markup

A note is an `<aside role="note">`. A plain `<aside>` is a `complementary` landmark. `role="note"` makes it a note instead, so it does not add a landmark to the page. The visible title labels the note, and the plugin does not use `role="alert"`, which is for content that changes while the page is open.

The icon is an `<svg>` with `aria-hidden="true"` and `focusable="false"`, so assistive technology skips it.

A [folding note](../folding/) uses the native `<details>` element, so it works from the keyboard and reports its open state without script.

## Contrast

For the default look, on a white page in light mode and a `#1b1b1f` page in dark mode, with each type's tint (6 to 12% of the rule color) over the page:

| | Title and icon text on its tint | Border against the page |
|---|---|---|
| Light | at least 5.7:1 | between 1.29:1 and 1.84:1 |
| Dark | at least 7.6:1 | between 1.59:1 and 3.71:1 |

The title and icon use `--rn-text`, so they pass the 4.5:1 text minimum for every type. The soft border is a decoration. Do not rely on it, or on color alone, to tell types apart: each note also carries a title and an icon. The ratios hold for those two page colors. If you change `--rn-rule`, `--rn-text` or the page color, or use another look, check your own pair.

In the looks that color the title, the `quote` title is the page ink at 70% instead of `--rn-text`. It is included in the numbers above.

## Forced colors and print

With `forced-colors: active`, the border stays and the colors come from system colors. In print, the tint is dropped and the border is kept. Both rules live in the `modes` layer, which no look can override.

## Motion and transparency

The default look has no motion. The `glass` look drops its blur under `prefers-reduced-transparency`.

## Next steps

- [Theming and tokens](../theming/) changes colors and follows your site's light and dark mode.
- [Titles and icons](../titles-and-icons/) controls the title and icon that carry the meaning.
