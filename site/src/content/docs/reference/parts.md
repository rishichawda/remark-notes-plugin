---
title: Parts and data attributes
description: The markup of a note, the data attributes that style it, and the class names the plugin writes.
---

## Markup

```html
<aside class="remark-note remark-note-tip" role="note" data-remark-note="tip" data-variant="band">
  <div class="remark-note-header" data-remark-part="header">
    <span class="remark-note-icon" data-remark-part="icon"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">…</svg></span>
    <span class="remark-note-title" data-remark-part="title">Pro tip</span>
  </div>
  <div class="remark-note-content" data-remark-part="content">…</div>
</aside>
```

## Data attributes

The shipped CSS selects these attributes and never class names, so `classPrefix` does not affect styling.

| Attribute | On | Value |
|---|---|---|
| `data-remark-note` | the `<aside>` | The canonical type: `note`, `tip`, `important`, `warning`, `quote` or `bonus`. |
| `data-variant` | the `<aside>` | The look name. Written only when the `variant` option is set. |
| `data-remark-part` | the four children | See the parts below. |

## Parts

| Value | Element | Holds |
|---|---|---|
| `header` | `<div>` | The icon and the title. |
| `icon` | `<span>` | The icon `<svg>`. Absent when `icons` is `false`. |
| `title` | `<span>` | The title, which may contain inline markup. |
| `content` | `<div>` | The body blocks of the note. |

## Class names

Each note also carries class names for your own CSS: `remark-note` and `remark-note-<type>` on the `<aside>`, and `remark-note-header`, `remark-note-icon`, `remark-note-title` and `remark-note-content` on the parts. With `classPrefix: 'my'` they become `my-remark-note`, `my-remark-note-tip`, `my-remark-note-header` and so on.

## Selecting a note

```css
[data-remark-note="warning"] [data-remark-part="title"] {
  text-transform: uppercase;
}
```

Your rule needs no extra specificity: the plugin's rules have none.
