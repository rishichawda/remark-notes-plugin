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
| `--rn-on-rule` | Ink drawn on a solid `--rn-rule` fill (the warning and caution headers in `band` and `pill`, the label in `neo`). Opt-in looks only. |
| `--rn-surface` | The page background that filled looks use (`layered`, `eyebrow`, `neo`, `gradient`). Default `#ffffff` in light and `#1b1b1f` in dark. |
| `--rn-ink` | Strong ink for borders, used by `neo`. Default `#14181c` in light and `#f3f3f5` in dark. |
| `--rn-font-size` | Text size of the whole note. Default `1em`, the size of the text around it. A note inside another note keeps the outer size and ignores it. |

## Per-type palette

The stylesheet sets these on each `[data-remark-note]` element. To change them, write a rule that targets the note (`[data-remark-note="tip"]`). The same tokens on an ancestor are shadowed by the note's own.

| Token | Controls |
|---|---|
| `--rn-light-rule` | Rule color in light mode. |
| `--rn-light-text` | Title and icon color in light mode. |
| `--rn-light-on-rule` | Ink on a solid fill in light mode. `#0b0b0d` for every type. |
| `--rn-dark-rule` | Rule color in dark mode. |
| `--rn-dark-text` | Title and icon color in dark mode. |
| `--rn-dark-on-rule` | Ink on a solid fill in dark mode. `#0b0b0d` for every type. |

Default values:

| Type | Light rule | Light text | Dark rule | Dark text |
|---|---|---|---|---|
| `note` | `#4c83c0` | `#2f6094` | `#8dc2fe` | `#bcdbff` |
| `tip` | `#499442` | `#2f6e2a` | `#87d47f` | `#aaeca2` |
| `important` | `#a25ec2` | `#7b3d97` | `#dfa1fe` | `#ecc8ff` |
| `warning` | `#cf7e00` | `#854f02` | `#ffb15e` | `#ffcd9b` |
| `caution` | `#d1433f` | `#b02a27` | `#ff8f89` | `#ffc4c0` |
| `quote` | `#7c7f92` | `#5a5c6f` | `#adafc4` | `#d3d6ec` |
| `bonus` | `#209385` | `#046d61` | `#6bd3c2` | `#96eadc` |

## Severity and icon tokens

Set on each note by the stylesheet. Override them in a rule that targets the note.

| Token | Controls | Default |
|---|---|---|
| `--rn-border-mix` | Percentage of the rule color in the border. | `22%`; `18%` for `note` and `quote`, `30%` for `important`, `48%` for `warning` and `caution` |
| `--rn-bg-mix` | Percentage of the rule color in the background tint. | `8%`; `6%` for `note` and `quote`, `10%` for `important`, `12%` for `warning` and `caution` |
| `--rn-icon-sw` | Icon stroke width. | `1.75`; `1.95` for `important`, `2.2` for `warning` and `caution` |
| `--rn-icon-cap` | Icon stroke line cap. | `round` |
| `--rn-icon-join` | Icon stroke line join. | `round` |
| `--rn-icon-body-fill` | Fill of the icon outline (the `body` path). | `--rn-text` at 16% |

## Related

- [Theming and tokens](../../guides/theming/) shows where to set them, with examples.
- [Parts and data attributes](../parts/) lists the selectors a token applies to.
- Each [look page](../../looks/tint/) lists the tokens that look reads and sets.
