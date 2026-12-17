<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://rishichawda.github.io/remark-notes-plugin/logo-dark.png">
    <img src="https://rishichawda.github.io/remark-notes-plugin/logo-light.png" alt="remark notes" width="320">
  </picture>
</p>

# remark-notes-plugin

A remark plugin that turns markdown blockquotes into styled note callouts, with a custom title, six types, light and dark themes and ten looks.

![Test Status](https://img.shields.io/github/actions/workflow/status/rishichawda/remark-notes-plugin/test.yml?branch=main&label=tests)
![npm](https://img.shields.io/npm/v/remark-notes-plugin)
![License](https://img.shields.io/npm/l/remark-notes-plugin)

[Documentation](https://rishichawda.github.io/remark-notes-plugin/) · [npm](https://www.npmjs.com/package/remark-notes-plugin) · [Issues](https://github.com/rishichawda/remark-notes-plugin/issues)

```markdown
> [!tip] Pro tip
> Put the marker on the first line of a blockquote. Text after it becomes the title.
```

```html
<aside class="remark-note remark-note-tip" role="note" data-remark-note="tip">
  <div class="remark-note-header" data-remark-part="header">
    <span class="remark-note-icon" data-remark-part="icon"><svg>…</svg></span>
    <span class="remark-note-title" data-remark-part="title">Pro tip</span>
  </div>
  <div class="remark-note-content" data-remark-part="content">
    <p>Put the marker on the first line of a blockquote. Text after it becomes the title.</p>
  </div>
</aside>
```

## Install

```bash
npm install remark-notes-plugin
```

Requires Node.js 22 or later. The package is ESM and ships its own TypeScript types.

## Quickstart

```typescript
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import remarkNotes from 'remark-notes-plugin'

const file = await unified()
  .use(remarkParse)
  .use(remarkNotes)
  .use(remarkRehype)
  .use(rehypeStringify)
  .process('> [!note]\n> This is a note.')

console.log(String(file))
```

The plugin must run before `remark-rehype`. The default stylesheet is injected into each document as a `<style>` element, so there is nothing else to import. The documentation has setup pages for Astro, Docusaurus, Next.js (Fumadocs and Nextra), Eleventy, Gatsby and plain Node. Astro 7 needs `@astrojs/markdown-remark` installed before `markdown.remarkPlugins` works: `npm install @astrojs/markdown-remark`.

For bundlers that target the browser, `remark-notes-plugin/browser` gives the same output, never injects styles and imports no Node built-ins.

## Note types

| Type | Use it for | Aliases |
|---|---|---|
| `note` | General information | `info` |
| `tip` | Suggestions and best practices | `hint` |
| `important` | Information the reader must not miss | |
| `warning` | Risks and breaking behavior | `caution`, `attention`, `danger`, `error` |
| `quote` | Quotations and references | `cite` |
| `bonus` | Optional extra material | |

Markers are case-insensitive. An unknown marker, or a marker directly followed by `-` or `+` (`[!tip]-`, reserved for folding), leaves the blockquote untouched.

## Titles

The text after the marker on the same line is the title, and it can contain inline markdown:

```markdown
> [!warning] Breaks **existing** configs
> The body starts on the next line.
```

Without one, the title is the type name (aliases show the canonical name: `[!caution]` shows `warning`). Set your own defaults, for example to translate them, with the `titles` option.

## Options

```typescript
unified().use(remarkNotes, {
  classPrefix: 'docs',
  injectStyles: false,
  titles: { tip: 'Astuce', warning: 'Attention' },
  variant: 'band',
  icons: { tip: { body: 'M…', mark: 'M…' } },
})
```

| Option | Type | Default | What it does |
|---|---|---|---|
| `classPrefix` | `string` | `''` | Prepended to every generated class name (`remark-note` becomes `docs-remark-note`). The shipped CSS does not use classes, so the prefix does not affect styling. |
| `injectStyles` | `boolean` | `true` | Inject the core stylesheet once per document. Set `false` to import `remark-notes-plugin/styles.css` yourself. |
| `titles` | `Partial<Record<Type, string>>` | `{}` | Default title for each canonical type. An inline title wins. |
| `variant` | `'tint'` or a look name | none | Sets `data-variant` on each note. Looks other than `tint` need their stylesheet (see below). |
| `icons` | `false` or `Partial<Record<Type, { body: string; mark?: string }>>` | built in | Replace icons per type, or `false` to remove them. `body` and `mark` are SVG path data on a 24 by 24 grid. |

## Looks

The core stylesheet is the default look, `tint`. Nine more ship as opt-in files: `layered`, `marginalia`, `eyebrow`, `band`, `pill`, `neo`, `terminal`, `gradient` and `glass`. Set the option and import the file next to the core stylesheet:

```typescript
unified().use(remarkNotes, { variant: 'band' })
```

```typescript
import 'remark-notes-plugin/styles.css' // only when injectStyles is false
import 'remark-notes-plugin/looks/band.css'
```

`layered`, `eyebrow`, `neo` and `gradient` fill the note with `--rn-surface`, and `neo` draws its border in `--rn-ink` (see Theming). `glass` is made for a note that sits over an image or a gradient. The `eyebrow` watermark always draws the built-in icon, even with a custom `icons` option.

## Theming

The stylesheet reads these custom properties and never sets them, so a value on any ancestor (`:root`, a prose wrapper) or on a note applies to every note:

| Property | Controls |
|---|---|
| `--rn-rule` | Border, tint and icon color |
| `--rn-text` | Title and icon text color |
| `--rn-on-rule` | Text on solid fills (the warning header in `band` and `pill`, the label in `neo`) |
| `--rn-surface` | Page background that fills use (`layered`, `eyebrow`, `neo`, `gradient`) |
| `--rn-ink` | Border color in `neo` |

```css
:root {
  --rn-rule: #0b7285;
  --rn-text: #0a5461;
}
```

To theme one type, set the per-type tokens on the note itself: `--rn-light-rule`, `--rn-light-text`, `--rn-dark-rule` and `--rn-dark-text`.

```css
[data-remark-note="tip"] {
  --rn-light-rule: #2f9e44;
  --rn-light-text: #237032;
}
```

Dark mode follows `prefers-color-scheme`, and also `data-theme="dark"` or a `dark` class on any ancestor. `data-theme="light"` overrides the OS preference. Forced-colors mode keeps the border in system colors, and print drops the tint.

All rules live in `@layer remark-notes` at zero specificity, so a plain selector in your own CSS wins without `!important`. To style the markup directly, select `[data-remark-note]`, `[data-remark-note="tip"]` or `[data-remark-part="title"]`.

Browser support: the stylesheet uses `@layer`, `color-mix()` and `light-dark()`. `light-dark()` is the newest of the three, so the floor is Chrome and Edge 123, Firefox 120 and Safari 17.5 (from the web-features data). It has been tested in Chrome and in WebKit 26, not in Firefox.

## Sanitizing

`rehype-sanitize` with its default schema removes the markup and leaves the injected CSS as visible text. Use the exported schema, turn off style injection and import the stylesheet instead:

```typescript
import rehypeSanitize from 'rehype-sanitize'
import remarkNotes, { remarkNotesSanitizeSchema } from 'remark-notes-plugin'

unified()
  .use(remarkParse)
  .use(remarkNotes, { injectStyles: false })
  .use(remarkRehype)
  .use(rehypeSanitize, remarkNotesSanitizeSchema)
  .use(rehypeStringify)
```

The schema keeps the note markup, restricts every attribute value to what the plugin writes, and strips `<style>`.

## Upgrading from 2.x

- Notes render as `<aside role="note">`, not `<blockquote>`. CSS that targets `blockquote.remark-note` must target `.remark-note` or `[data-remark-note]`.
- Text after the marker on the same line is the title. It was body text before.
- `warning` is a new type, so `> [!warning]` is now a note and no longer a plain blockquote. `caution`, `danger`, `error`, `attention`, `info`, `hint` and `cite` are aliases.
- `important` is purple, and `quote` and `bonus` have new colors. Each type has a new icon.
- `--rn-accent` is gone. Use `--rn-rule` and `--rn-text`.
- The stylesheet no longer matches `[class*="remark-note"]`. It selects `data-remark-note` and `data-remark-part`, so `classPrefix` only renames the classes.
- The CSS is in `@layer remark-notes`, and rules have zero specificity. Your own unlayered rules now win regardless of load order.
- `hast-util-sanitize` is a new runtime dependency.

## Development

```bash
yarn            # install dependencies
yarn build      # compile the plugin and build the stylesheets
yarn test:all   # run the test suites
yarn watch      # rebuild on change
```

The repository commits its Yarn 4 release in `.yarn/releases` and points to it from `.yarnrc.yml`, so `yarn` needs no setup beyond a Yarn already on your path (Corepack or a global install).

## Contributing

Bug reports, feature ideas and pull requests are welcome. A pull request should pass `yarn test:all` and update the documentation when it changes behavior.

## License

MIT
