---
title: Customization
---

<span class="handwritten pageKicker">the styling</span>

# Customization

## How the markup is styled

Notes render as `<aside role="note">`. The shipped CSS selects data attributes, never class names, and every rule sits in `@layer remark-notes` at zero specificity:

| Attribute | Where | Purpose |
|---|---|---|
| `data-remark-note="{type}"` | The note | Type: `note`, `tip`, `important`, `warning`, `quote` or `bonus` |
| `data-variant="{look}"` | The note | Look, only when the `variant` option is set |
| `data-remark-part="header"` | Header row | Icon and title |
| `data-remark-part="icon"` | Icon wrapper | The SVG icon |
| `data-remark-part="title"` | Title text | The title |
| `data-remark-part="content"` | Content wrapper | The note body |

The classes (`.remark-note`, `.remark-note-{type}`, `.remark-note-header`, `.remark-note-icon`, `.remark-note-title`, `.remark-note-content`) are hooks for your own CSS and for scripts. Because the shipped CSS does not use them, `classPrefix` renames them without any effect on styling.

```html
<aside class="remark-note remark-note-tip" role="note" data-remark-note="tip">
  <div class="remark-note-header" data-remark-part="header">
    <span class="remark-note-icon" data-remark-part="icon"><svg aria-hidden="true">...</svg></span>
    <span class="remark-note-title" data-remark-part="title">Pro tip</span>
  </div>
  <div class="remark-note-content" data-remark-part="content">
    <p>Note content...</p>
  </div>
</aside>
```

## Custom class prefix

```javascript
unified().use(remarkNotes, { classPrefix: 'my' });
// Generates: class="my-remark-note my-remark-note-tip",
// my-remark-note-header, my-remark-note-icon, my-remark-note-title, my-remark-note-content
```

## Looks

The core stylesheet is the default look, `tint`: a soft tinted card with a bare icon beside the title. Nine more ship as opt-in files, one per look: `layered`, `marginalia`, `eyebrow`, `band`, `pill`, `neo`, `terminal`, `gradient` and `glass`. Set the `variant` option and import the file next to the core stylesheet:

```javascript
unified().use(remarkNotes, { variant: 'band' });
```

```javascript
import 'remark-notes-plugin/styles.css';       // only when injectStyles is false
import 'remark-notes-plugin/looks/band.css';
```

Looks are never injected automatically. A note with a `variant` whose stylesheet is missing falls back to the default look.

| Look | Shape | Notes |
|---|---|---|
| `tint` | Rounded tinted card | Default, in the core stylesheet |
| `layered` | Gradient wash, two-layer shadow, light top edge | Reads `--rn-surface` |
| `marginalia` | No box: hanging icon, heavy rule above, hairline below | |
| `eyebrow` | Small-caps label, larger body, watermark icon | Reads `--rn-surface`. The watermark always draws the built-in icon, even with a custom `icons` option |
| `band` | Hairline frame, tinted header strip | Solid strip and heavier frame for `warning` |
| `pill` | Pill label, body hangs off a thin thread | Solid pill for `warning` |
| `neo` | Thick ink border, hard offset shadow, tilted label | Reads `--rn-ink` and `--rn-surface`. Halves its border and shadow below 480px |
| `terminal` | Monospace, dashed frame, bracketed label | Solid frame for `warning` |
| `gradient` | Two-hue border | Reads `--rn-surface`. The end hue is fixed per type. Keeps a solid border where `oklch` gradients are unsupported |
| `glass` | Translucent card with blur | Made for a note over an image or gradient. Drops the blur under reduced transparency |

The looks were checked against their design in Chrome, and their computed styles were compared with WebKit 26. They have not been run in Firefox.

## Theming with custom properties

The stylesheet reads these properties and never sets them, so a value on any ancestor (`:root`, a prose wrapper) or on a note applies to every note, in both color schemes. The nearest value wins.

| Property | Controls |
|---|---|
| `--rn-rule` | Border, tint and icon color |
| `--rn-text` | Title and icon text color |
| `--rn-on-rule` | Text on solid fills (the warning header in `band` and `pill`, the label in `neo`) |
| `--rn-surface` | Page background that `layered`, `eyebrow`, `neo` and `gradient` fill with. Defaults to white, or `#1b1b1f` in dark mode |
| `--rn-ink` | Border color in `neo`. Defaults to `#14181c`, or `#f3f3f5` in dark mode |

```css
:root {
  --rn-rule: #0b7285;
  --rn-text: #0a5461;
}
```

When your page is not white or `#1b1b1f`, set `--rn-surface` so the looks that fill the note match it:

```css
:root { --rn-surface: #faf6ee; }
```

### One type

Each type sets its own palette on the note: `--rn-light-rule`, `--rn-light-text`, `--rn-dark-rule` and `--rn-dark-text`, plus `--rn-light-on-rule` and `--rn-dark-on-rule`. To theme one type, set them on the note element. Setting them on an ancestor has no effect, because the note's own values are closer.

```css
[data-remark-note="tip"] {
  --rn-light-rule: #2f9e44;
  --rn-light-text: #237032;
  --rn-dark-rule: #8ce99a;
  --rn-dark-text: #b2f2bb;
}
```

### Severity and icon tokens

| Property | Controls |
|---|---|
| `--rn-border-mix`, `--rn-bg-mix` | How strongly the rule color shows in the border and the background tint |
| `--rn-icon-sw` | Icon stroke width |
| `--rn-icon-cap`, `--rn-icon-join` | Icon stroke caps and joins |
| `--rn-icon-body-fill` | Fill of the icon outline |

## Overriding styles

Rules in `@layer remark-notes` lose to any unlayered CSS, and they have zero specificity, so a plain selector in your own stylesheet wins without `!important` and in any load order:

```css
[data-remark-note] {
  padding: 2rem;
  border-radius: 12px;
}

[data-remark-note] [data-remark-part="title"] {
  letter-spacing: 0.02em;
}
```

If another layered stylesheet competes with the plugin, declare the layer order yourself: `@layer base, remark-notes, overrides;`.

## Dark mode

Notes follow `prefers-color-scheme` by default. They also follow a manual toggle: a `data-theme="dark"` attribute or a `dark` class on any ancestor switches them to dark, and `data-theme="light"` overrides a dark OS preference. Docusaurus sets `data-theme` on `<html>`, so notes follow its toggle with no extra CSS. For another toggle, add the attribute or class it sets, or change the palette tokens above under your own selector.

## Icons

Replace an icon per type, or remove all of them:

```javascript
unified().use(remarkNotes, {
  icons: { tip: { body: 'M12 3l2.5 6H21l-5.2 3.8 2 6.2L12 15l-5.8 4 2-6.2L3 9h6.5Z', mark: 'M12 8v4' } },
});

unified().use(remarkNotes, { icons: false });
```

`body` is the outline, which the stylesheet tints, and `mark` is the glyph drawn over it. Both are SVG path data on a 24 by 24 grid. Stroke width, caps and the outline tint come from the icon tokens above, not from the paths.

## Example: monochrome theme

```css
:root {
  --rn-rule: #64748b;
  --rn-text: #334155;
}
```

See [Troubleshooting](./troubleshooting) if your overrides aren't taking effect.
