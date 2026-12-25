<p align="center">
  <a href="https://rishichawda.github.io/remark-notes-plugin/logo-dark.png#gh-dark-mode-only"><img src="https://rishichawda.github.io/remark-notes-plugin/logo-dark.png#gh-dark-mode-only" alt="remark notes" width="320"></a><a href="https://rishichawda.github.io/remark-notes-plugin/logo-light.png#gh-light-mode-only"><img src="https://rishichawda.github.io/remark-notes-plugin/logo-light.png#gh-light-mode-only" alt="remark notes" width="320"></a>
</p>

# remark-notes-plugin

Turn markdown blockquotes into note callouts. Seven types plus your own, folding, inline titles, ten looks, light and dark mode, and an accessible `<aside>`. A remark plugin for Astro, Docusaurus, Next.js, Eleventy, Gatsby and any unified pipeline.

![Test Status](https://img.shields.io/github/actions/workflow/status/rishichawda/remark-notes-plugin/test.yml?branch=main&label=tests)
![npm](https://img.shields.io/npm/v/remark-notes-plugin)
![License](https://img.shields.io/npm/l/remark-notes-plugin)

[Documentation](https://rishichawda.github.io/remark-notes-plugin/) · [Get started](https://rishichawda.github.io/remark-notes-plugin/start/get-started/) · [Looks](https://rishichawda.github.io/remark-notes-plugin/looks/tint/) · [Upgrading from 2.x](https://rishichawda.github.io/remark-notes-plugin/start/upgrading/) · [Changelog](https://rishichawda.github.io/remark-notes-plugin/reference/changelog/)

```markdown
> [!tip] Pick a look
> Import one extra stylesheet next to the core file and set `variant`.
```

<a href="https://rishichawda.github.io/remark-notes-plugin/readme-notes-dark.png#gh-dark-mode-only"><img src="https://rishichawda.github.io/remark-notes-plugin/readme-notes-dark.png#gh-dark-mode-only" alt="Seven notes rendered by the plugin: note, tip, important, warning, caution, quote and bonus, each with a title, an icon and a tinted background." width="720"></a><a href="https://rishichawda.github.io/remark-notes-plugin/readme-notes-light.png#gh-light-mode-only"><img src="https://rishichawda.github.io/remark-notes-plugin/readme-notes-light.png#gh-light-mode-only" alt="Seven notes rendered by the plugin: note, tip, important, warning, caution, quote and bonus, each with a title, an icon and a tinted background." width="720"></a>

## What is this?

A [remark](https://github.com/remarkjs/remark) plugin that finds blockquotes whose first line is a marker such as `[!tip]` and turns each into an `<aside role="note">` with a title, an icon and a stylesheet. The marker follows GitHub's alert syntax (`> [!NOTE]`), with an optional title after it, and the source stays a readable blockquote where the plugin does not run.

## When should I use this?

Use it when your docs or blog are written in markdown and you want callouts that follow the reader's light or dark setting, can be restyled with CSS custom properties and come in ten looks. It runs anywhere remark plugins run. See [Limits](#limits) for what it does not do.

## Install

```bash
npm install remark-notes-plugin
```

The package is ESM and ships its own TypeScript types. It needs Node.js 22 or later and is tested on 22 and 24.

## Use it in your framework

Add the plugin to your site's markdown pipeline. In Astro:

```javascript
// astro.config.mjs
import { defineConfig } from 'astro/config'
import remarkNotes from 'remark-notes-plugin'

export default defineConfig({
  markdown: {
    remarkPlugins: [remarkNotes],
  },
})
```

Astro 7 also needs `npm install @astrojs/markdown-remark`. The plugin injects its stylesheet into each page, so there is nothing else to import.

| Setup | Guide |
|---|---|
| Astro and Starlight | [Astro](https://rishichawda.github.io/remark-notes-plugin/frameworks/astro/) |
| Docusaurus | [Docusaurus](https://rishichawda.github.io/remark-notes-plugin/frameworks/docusaurus/) |
| Next.js with Fumadocs or Nextra | [Next.js](https://rishichawda.github.io/remark-notes-plugin/frameworks/nextjs/) |
| Eleventy | [Eleventy](https://rishichawda.github.io/remark-notes-plugin/frameworks/eleventy/) |
| Gatsby | [Gatsby](https://rishichawda.github.io/remark-notes-plugin/frameworks/gatsby/) |
| Scripts and any unified pipeline | [Node and unified](https://rishichawda.github.io/remark-notes-plugin/frameworks/node/) |

The plugin must run before `remark-rehype`.

## Note types

| Type | Use it for | Aliases |
|---|---|---|
| `note` | General information | `info` |
| `tip` | Suggestions and best practices | `hint` |
| `important` | Information the reader must not miss | |
| `warning` | Risks and breaking behavior | `attention`, `danger`, `error` |
| `caution` | Actions that can cause damage or cannot be undone | |
| `quote` | Quotations and references | `cite` |
| `bonus` | Optional extra material | |

Markers are case-insensitive. A `-` or `+` after the marker makes the note [fold](https://rishichawda.github.io/remark-notes-plugin/guides/folding/). The text after the marker on the same line is the title, and it can contain inline markdown. Without one, the title is the type name, capitalized.

## Looks

<a href="https://rishichawda.github.io/remark-notes-plugin/readme-looks-dark.png#gh-dark-mode-only"><img src="https://rishichawda.github.io/remark-notes-plugin/readme-looks-dark.png#gh-dark-mode-only" alt="The ten looks, each labeled with its name: tint, band, pill, terminal, marginalia, layered, eyebrow, neo, gradient and glass." width="720"></a><a href="https://rishichawda.github.io/remark-notes-plugin/readme-looks-light.png#gh-light-mode-only"><img src="https://rishichawda.github.io/remark-notes-plugin/readme-looks-light.png#gh-light-mode-only" alt="The ten looks, each labeled with its name: tint, band, pill, terminal, marginalia, layered, eyebrow, neo, gradient and glass." width="720"></a>

The default look is `tint`. Nine more ship as opt-in stylesheets: `layered`, `marginalia`, `eyebrow`, `band`, `pill`, `neo`, `terminal`, `gradient` and `glass`. Set the option and import the file next to the core stylesheet:

```javascript
remarkPlugins: [[remarkNotes, { variant: 'band' }]]
```

```javascript
import 'remark-notes-plugin/styles.css' // only when injectStyles is false
import 'remark-notes-plugin/looks/band.css'
```

See all ten on the [looks gallery](https://rishichawda.github.io/remark-notes-plugin/looks/tint/), and [Choosing a look](https://rishichawda.github.io/remark-notes-plugin/guides/choosing-a-look/) for which one fits.

## Theming

Every color is a CSS custom property that the stylesheet reads and never sets, so a value on `:root` or on a wrapper applies to every note. To add a type of your own, declare it with the `types` option and give it colors:

```javascript
remarkPlugins: [[remarkNotes, { types: { success: { aliases: ['done'] } } }]]
```

```css
[data-remark-note="success"] {
  --rn-light-rule: #1a7f37;
  --rn-light-text: #116329;
  --rn-dark-rule: #3fb950;
  --rn-dark-text: #7ee787;
}
```

`> [!success]` then renders as a note. Without the CSS it is gray.

Colors for every note:

```css
:root {
  --rn-rule: #0b7285;
  --rn-text: #0a5461;
}
```

All rules live in `@layer remark-notes` at zero specificity, so a plain selector in your own CSS wins without `!important`. Dark mode follows `prefers-color-scheme`, `data-theme="dark"` and a `dark` class on any ancestor. The [theming guide](https://rishichawda.github.io/remark-notes-plugin/guides/theming/) lists every token.

## Options

```typescript
unified().use(remarkNotes, {
  titles: { tip: 'Astuce', warning: 'Attention' },
  variant: 'band',
  icons: false,
  injectStyles: false,
  classPrefix: 'docs',
})
```

| Option | Type | Default | What it does |
|---|---|---|---|
| `titles` | `Partial<Record<Type, string>>` | `{}` | Default title for each type. An inline title wins. |
| `variant` | `'tint'` or a look name | none | Sets `data-variant` on each note. Looks other than `tint` need their stylesheet. |
| `icons` | `false` or per-type SVG paths | built in | Replace the icons, or `false` to remove them. |
| `types` | `Record<string, CustomNoteType>` | `{}` | Your own note types, each with an optional `title`, `icon` and `aliases`. |
| `injectStyles` | `boolean` | `true` | Inject the core stylesheet into each document. Set `false` to import `remark-notes-plugin/styles.css` yourself. |
| `classPrefix` | `string` | `''` | Prepended to every generated class name. The shipped CSS selects data attributes, so the prefix does not affect styling. |

The [options reference](https://rishichawda.github.io/remark-notes-plugin/reference/options/) has the details, and [Titles and icons](https://rishichawda.github.io/remark-notes-plugin/guides/titles-and-icons/) shows how to translate titles and swap icons.

## Limits

- The stylesheet uses `@layer`, `color-mix()` and `light-dark()`, so it needs Chrome and Edge 123, Firefox 120 or Safari 17.5. It has been tested in Chrome, WebKit and Firefox.
- `rehype-sanitize` with its default schema removes the notes. Use the exported `remarkNotesSanitizeSchema`, or `createRemarkNotesSanitizeSchema({ types })` with your own types, as the [sanitizing guide](https://rishichawda.github.io/remark-notes-plugin/guides/sanitizing/) shows.

## Upgrading from 2.x

3.0 changes the markup and the stylesheet:

- Notes render as `<aside role="note">`, not `<blockquote>`, so CSS that targets `blockquote.remark-note` must change.
- Text after the marker on the same line is the title. It was body text before.
- `--rn-accent` is gone. Use `--rn-rule` and `--rn-text`.

The [upgrade guide](https://rishichawda.github.io/remark-notes-plugin/start/upgrading/) covers every change, and the [changelog](https://rishichawda.github.io/remark-notes-plugin/reference/changelog/) lists them by release.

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
