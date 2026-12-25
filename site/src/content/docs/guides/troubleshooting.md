---
title: Troubleshooting
description: Fix notes that render as plain blockquotes, missing styles, a look that does not apply, and build errors in Astro, Nextra and Gatsby.
head:
  - tag: title
    content: Troubleshoot remark-notes-plugin notes, styles and builds
---

Find the symptom, check the cause, apply the fix. Each section starts with what you see.

## The note renders as a plain blockquote

The plugin leaves a blockquote alone when its marker does not match. Check these in order:

1. The first line is `> [!type]`, with the exclamation mark and brackets. `> [tip]` stays a blockquote.
2. The type is one of `note`, `tip`, `important`, `warning`, `quote` or `bonus`, an alias such as `info`, `hint`, `caution`, `danger` or `cite`, or a type declared with `types`. Case does not matter, so `[!TIP]` works.
3. The marker is not directly followed by `-` or `+`. `> [!tip]-` is reserved for folding, so the plugin leaves it as a blockquote.
4. `remarkNotes` runs after `remarkParse` and before `remarkRehype`. See [Node and unified](../../frameworks/node/).

An unknown type such as `> [!danger-zone]` is ignored without a warning. To add a type, declare it with the [`types` option](../titles-and-icons/#your-own-types).

## The note has no styles

The plugin adds its stylesheet to each document as a `<style>` element. It does not add it when you set `injectStyles: false`. In that case import `remark-notes-plugin/styles.css` yourself. [Sanitizing](../sanitizing/) explains why a sanitizing pipeline needs this.

## A look does not apply

Setting `variant: 'band'` writes `data-variant="band"` on each note. The look itself is a separate stylesheet that you import, for example `import 'remark-notes-plugin/looks/band.css'`. Without that import the note shows the default `tint` look. [Choosing a look](../choosing-a-look/) lists the file for each look.

## Your own CSS does not win

All plugin rules sit in `@layer remark-notes` at zero specificity, so a plain selector in your own stylesheet wins in any load order. If it does not, another layered stylesheet comes after `remark-notes`. Declare the order yourself: `@layer base, remark-notes, overrides;`. See [Theming and tokens](../theming/).

CSS written for 2.x that targets `blockquote.remark-note` no longer matches, because notes are `<aside>` elements. Use `.remark-note` or `[data-remark-note]`. [Upgrading from 2.x](../../start/upgrading/) lists every selector change.

## Dark mode does not follow your toggle

Notes follow `prefers-color-scheme`, then `data-theme="dark"` or a `dark` class on any ancestor. If your toggle sets a different attribute, set `color-scheme` yourself. [Theming and tokens](../theming/) shows the rule.

## Astro does not load the plugin

Astro 7 loads `markdown.remarkPlugins` through `@astrojs/markdown-remark`, so install it next to the plugin. See [Astro](../../frameworks/astro/).

## Nextra fails on Next.js 16

The error reads "does not have serializable options". Nextra 4 on Next.js 16 needs webpack for plugins passed to `mdxOptions.remarkPlugins`. Run `next dev --webpack` and `next build --webpack`. See [Next.js](../../frameworks/nextjs/).

## Gatsby fails to compile an MDX page

The error reads "Cannot read properties of undefined (reading 'length')". Version 2.1.0 wrote one tree node without a `children` array, and `remark-unwrap-images` in `gatsby-plugin-mdx` reads `children.length` on every paragraph. Upgrade to 3.0, which fixes it. See [Gatsby](../../frameworks/gatsby/).

## `require()` returns an object, not a function

The package is ESM. Read the default export: `require('remark-notes-plugin').default`. See [Node and unified](../../frameworks/node/).

## Still stuck

[Open an issue](https://github.com/rishichawda/remark-notes-plugin/issues) with your plugin version, your pipeline or framework config, and the markdown that does not render.

## Next steps

- [Options](../../reference/options/) lists every option and its default.
- [Parts and data attributes](../../reference/parts/) shows the markup your CSS can select.
