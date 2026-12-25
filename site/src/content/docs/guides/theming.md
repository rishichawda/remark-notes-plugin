---
title: Theming and tokens
description: Choose a look, change colors with --rn-* custom properties, and follow your site's light and dark mode.
---

Change how notes look without touching the markup: pick a look, recolor with `--rn-*` custom properties, and follow your site's light and dark mode.

## Choose a look

The core stylesheet is the default look, `tint`. Nine more ship as opt-in files. Set the option and import the file next to the core stylesheet:

```javascript
unified().use(remarkNotes, { variant: 'band' })
```

```javascript
import 'remark-notes-plugin/styles.css' // only when injectStyles is false
import 'remark-notes-plugin/looks/band.css'
```

Without a look's stylesheet, `data-variant` has no visual effect. Looks are never injected for you. [Choosing a look](../choosing-a-look/) compares all ten.

A few looks have a requirement:

- `layered`, `eyebrow`, `neo` and `gradient` fill the note with `--rn-surface`, so set it to your page background if that is not white (light) or `#1b1b1f` (dark).
- `neo` draws its border in `--rn-ink`.
- `glass` is made for a note that sits over an image or a gradient.
- The `eyebrow` watermark always draws the built-in icon, even with a custom `icons` option.

## Change colors

The stylesheet reads six custom properties and never sets them, so a value on any ancestor (`:root`, a prose wrapper) or on a note applies to every note.

```css
:root {
  --rn-rule: #0b7285;
  --rn-text: #0a5461;
}
```

To theme one type, set the per-type tokens on the note itself. A value set on an ancestor is shadowed by the note's own per-type tokens, so target the note:

```css
[data-remark-note="tip"] {
  --rn-light-rule: #2f9e44;
  --rn-light-text: #237032;
}
```

The full list is on the [tokens reference](../../reference/tokens/).

## Change the text size

A note takes the text size of the page around it, so it follows your article text and the reader's browser font size. Titles, icons and spacing scale with it. The `terminal` body is a little smaller, because monospace text looks larger at the same size.

To set another size, use `--rn-font-size`:

```css
:root {
  --rn-font-size: 0.9375rem; /* 15px at the default browser font size */
}
```

A note inside another note keeps the size of the outer note.

## Light and dark

Each note sets `color-scheme` from, in order: the OS preference (`prefers-color-scheme`), then `data-theme="dark"` or a `dark` class on any ancestor, then `data-theme="light"` on an ancestor as an explicit light override. The palettes use `light-dark()`, so the same tokens carry both schemes.

If your site's toggle sets something else, such as `data-mode`, set the scheme yourself:

```css
[data-mode='dark'] [data-remark-note] {
  color-scheme: dark;
}
```

## Override with your own CSS

All rules sit in `@layer remark-notes`, and every selector is wrapped in `:where()`, so a plain selector in your own CSS wins without `!important`. Style the markup through the data attributes: `[data-remark-note]`, `[data-remark-note="tip"]` and `[data-remark-part="title"]`. See [Parts](../../reference/parts/).

Inside `remark-notes` the sublayers run `core`, `looks`, `types`, `modes`, so a type step such as the heavier icon stroke on `important` and `warning`, or the quote styling, holds in every look. If you add rules to a sublayer yourself, `remark-notes.types` beats `remark-notes.looks`. Unlayered rules beat all of them.

If another layered stylesheet sits ahead of yours, declare the layer order yourself: `@layer base, remark-notes, overrides;`.

## Colors for your own types

A type declared with `types` starts gray. Set its palette on the note:

```css
[data-remark-note="success"] {
  --rn-light-rule: #1a7f37;
  --rn-light-text: #116329;
  --rn-dark-rule: #3fb950;
  --rn-dark-text: #7ee787;
}
```

The `eyebrow` watermark of a custom type is the `note` icon, whatever icon you gave it.

## Tailwind CSS

With Tailwind CSS v4, import the note styles after Tailwind, and set `injectStyles: false` so the file is included once:

```css
@import "tailwindcss";
@import "remark-notes-plugin/styles.css";
```

In the other order, Tailwind's reset wins over the note styles and notes lose their padding, margins and borders. In Tailwind CSS v3, the reset removes note borders in either order.

Inside a `prose` container from Tailwind Typography, notes keep their spacing, and the text in them takes the Typography colors, line height, lists and links. Typography also draws backticks around inline code. To remove them inside notes:

```css
[data-remark-note] code::before,
[data-remark-note] code::after {
  content: none;
}
```

## Browser support

The stylesheet uses `@layer`, `color-mix()` and `light-dark()`. `light-dark()` is the newest of the three, so the floor is Chrome and Edge 123, Firefox 120 and Safari 17.5 (from the web-features data).

Two refinements are progressive enhancements. `text-wrap: pretty` and `balance` improve line breaks and are ignored where unsupported. The `gradient` look derives its second hue with relative color syntax, and keeps a solid border where that syntax or `oklch` gradients are missing.

## Next steps

- [Tokens](../../reference/tokens/) lists every custom property and its default.
- [Choosing a look](../choosing-a-look/) compares the ten looks.
