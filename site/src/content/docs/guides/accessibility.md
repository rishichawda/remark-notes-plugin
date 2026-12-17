---
title: Accessibility
description: The roles, contrast, forced-colors, print and motion behavior of a note, and what was not tested.
---

A note says what it is through its markup, not through color alone. This page lists the roles, contrast ratios and mode behavior that were measured, and what was not tested.

## Markup

A note is an `<aside role="note">`. A plain `<aside>` exposes an unnamed `complementary` landmark in Chrome's accessibility tree. `role="note"` removes that landmark. The visible title labels the note, and the plugin does not use `role="alert"`, which is for content that changes while the page is open.

The icon is an `<svg>` with `aria-hidden="true"` and `focusable="false"`, so assistive technology skips it.

## Contrast

Measured for the default look, on a white page in light mode and a `#1b1b1f` page in dark mode, with each type's shipped tint (8 to 11% of the rule color) composited over the page:

| | Title and icon text on its tint | Border against the page |
|---|---|---|
| Light | at least 5.45:1 | between 1.37:1 and 2.10:1 |
| Dark | at least 8.02:1 | between 1.75:1 and 3.42:1 |

The title and icon use `--rn-text`, so they pass the 4.5:1 text minimum for every type. The soft border is a decoration. Do not rely on it, or on color alone, to tell types apart: each note also carries a title and an icon. Other page backgrounds and the opt-in looks were not measured. If you change `--rn-rule`, `--rn-text` or the page color, check your own pair.

## Forced colors and print

With `forced-colors: active`, the border stays and the colors come from system colors. In print, the tint is dropped and the border is kept. Both rules live in the `modes` layer, which no look can override.

## Motion and transparency

The default look has no motion. The `glass` look drops its blur under `prefers-reduced-transparency`.

## Not tested

Real screen readers were not run. The `role="note"` behavior above comes from Chrome's accessibility tree only. Firefox was not tested.

## Next steps

- [Theming and tokens](../theming/) changes colors and follows your site's light and dark mode.
- [Titles and icons](../titles-and-icons/) controls the title and icon that carry the meaning.
