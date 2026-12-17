---
title: Tokens
description: Every --rn-* custom property in the core stylesheet, where to set it, and what it controls.
head:
  - tag: title
    content: remark-notes-plugin CSS custom properties reference
---

Every `--rn-*` custom property in the core stylesheet: the ones you set, the ones the stylesheet sets for each note, and what each controls. Names that start with `--_rn-` are internal and not part of the API.

## Host inputs

The stylesheet reads these and never sets them. Set one on any ancestor (`:root`, a prose wrapper) or on a note. The nearest value wins and applies to every type in both color schemes.

| Token | Controls |
|---|---|
| `--rn-rule` | Border, tint and icon base color. |
| `--rn-text` | Title and icon color. |
| `--rn-on-rule` | Ink drawn on a solid `--rn-rule` fill (the warning header in `band` and `pill`, the label in `neo`). Opt-in looks only. |
| `--rn-surface` | The page background that filled looks use (`layered`, `eyebrow`, `neo`, `gradient`). Default `#ffffff` in light and `#1b1b1f` in dark. |
| `--rn-ink` | Strong ink for borders, used by `neo`. Default `#14181c` in light and `#f3f3f5` in dark. |

## Per-type palette

The stylesheet sets these on each `[data-remark-note]` element. To change them, write a rule that targets the note (`[data-remark-note="tip"]`). The same tokens on an ancestor are shadowed by the note's own.

| Token | Controls |
|---|---|
| `--rn-light-rule` | Rule color in light mode. |
| `--rn-light-text` | Title and icon color in light mode. |
| `--rn-light-on-rule` | Ink on a solid fill in light mode. |
| `--rn-dark-rule` | Rule color in dark mode. |
| `--rn-dark-text` | Title and icon color in dark mode. |
| `--rn-dark-on-rule` | Ink on a solid fill in dark mode. |

Default values:

| Type | Light rule | Light text | Dark rule | Dark text |
|---|---|---|---|---|
| `note` | `#558ac3` | `#386697` | `#b0d5fe` | `#d7eaff` |
| `tip` | `#45882d` | `#35701f` | `#a9e496` | `#bcefad` |
| `important` | `#904baf` | `#692d84` | `#ca8fe7` | `#e8bbff` |
| `warning` | `#a26209` | `#824d03` | `#faae5b` | `#fbb976` |
| `quote` | `#696c89` | `#50536c` | `#a6aac5` | `#b9bcd3` |
| `bonus` | `#068b77` | `#00594c` | `#6bceb9` | `#98ead7` |

## Severity and icon tokens

Set on each note by the stylesheet. Override them in a rule that targets the note.

| Token | Controls | Default |
|---|---|---|
| `--rn-border-mix` | Percentage of the rule color in the border. | `22%`; `28%` for `important`, `46%` for `warning` |
| `--rn-bg-mix` | Percentage of the rule color in the background tint. | `8%`; `9%` for `important`, `11%` for `warning` |
| `--rn-icon-sw` | Icon stroke width. | `1.75`; `2` for `warning` |
| `--rn-icon-cap` | Icon stroke line cap. | `round` |
| `--rn-icon-join` | Icon stroke line join. | `round` |
| `--rn-icon-body-fill` | Fill of the icon outline (the `body` path). | `--rn-text` at 16% |

## Related

- [Theming and tokens](../../guides/theming/) shows where to set them, with examples.
- [Parts and data attributes](../parts/) lists the selectors a token applies to.
- Each [look page](../../looks/tint/) lists the tokens that look reads and sets.
