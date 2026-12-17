---
title: Frameworks
description: Add remark-notes-plugin to unified, Docusaurus, Astro, Next.js and Eleventy, and what was and was not checked for each.
---

Each section says what was built to check it. A setup marked "not checked" is a description of how the framework takes remark plugins, not something that was run. Firefox and screen readers were not part of any check.

## unified

```javascript
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import remarkNotes from 'remark-notes-plugin'

const html = await unified()
  .use(remarkParse)
  .use(remarkNotes, { injectStyles: false })
  .use(remarkRehype)
  .use(rehypeStringify)
  .process(markdown)
```

Run `remarkNotes` after `remarkParse` and before `remarkRehype`. With `injectStyles: false`, import `remark-notes-plugin/styles.css` in your page or bundle. If you sanitize the output, see [Sanitizing](../../guides/sanitizing/).

## Astro

Astro 7 needs `@astrojs/markdown-remark` installed before `markdown.remarkPlugins` works. Without it the config fails to load.

```bash
npm install remark-notes-plugin @astrojs/markdown-remark
```

```javascript
// astro.config.mjs
import { defineConfig } from 'astro/config'
import remarkNotes from 'remark-notes-plugin'

export default defineConfig({
  markdown: {
    remarkPlugins: [[remarkNotes, { variant: 'tint' }]],
  },
})
```

Checked: Astro 7.5 with Starlight 0.43, a real build. This documentation site is built that way. The built pages hold the `<aside>` markup and one `<style>` element. Starlight's own `:::note` asides keep working next to `> [!note]` notes, but they are separate components with their own look.

## Docusaurus

```javascript
// docusaurus.config.js
import remarkNotes from 'remark-notes-plugin'

export default {
  presets: [
    ['classic', {
      docs: { remarkPlugins: [remarkNotes] },
    }],
  ],
}
```

Checked: a Docusaurus 3.10 build with the plugin passed through `docs.remarkPlugins` of the classic preset. The config above was not built in exactly this form. The built page holds the `<aside role="note">` and one `<style>` element. Docusaurus builds reuse a webpack cache, so after you upgrade the plugin run `docusaurus clear` before you look at the output. Docusaurus `:::note` admonitions use a different syntax and can sit next to these notes.

## Next.js

Fumadocs 17 (`fumadocs-mdx` 16) on Next.js 16.5 built with the plugin when it was given through the `mdxOptions.remarkPlugins` of the docs collection. The snippet below shows that option path. It was not built in exactly this form.

```javascript
import remarkNotes from 'remark-notes-plugin'

// In the call to defineDocs, which fumadocs-mdx 16.1.4 exports from 'fumadocs-mdx/macro':
defineDocs({
  docs: { mdxOptions: { remarkPlugins: [remarkNotes] } },
})
```

The Fumadocs and Nextra builds ran against a pre-release build of 3.0 and were not repeated with the final package.

Checked with Nextra 4.6 only on Next.js 15.5 with `zod@4.1.12` pinned. With the then-current `zod@4.6.7` the Nextra layout failed to render with and without this plugin. Nextra on Next.js 16.5 with the pin was not tested.

The option path below was built; the file was not built in exactly this form.

```javascript
// next.config.mjs
import nextra from 'nextra'
import remarkNotes from 'remark-notes-plugin'

const withNextra = nextra({
  mdxOptions: { remarkPlugins: [remarkNotes] },
})

export default withNextra({})
```

Not checked: `@next/mdx` and the other Next.js MDX setups. Where you process markdown yourself, for example in a server component, the [unified](#unified) setup applies.

## Eleventy

```bash
npm install @fec/eleventy-plugin-remark remark-notes-plugin
```

```javascript
// eleventy.config.cjs
const eleventyRemark = require('@fec/eleventy-plugin-remark')
const remarkNotes = require('remark-notes-plugin').default

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(eleventyRemark, {
    plugins: [remarkNotes],
  })
}
```

The `.default` is required: `require()` of an ESM package returns the module namespace, not the plugin function. Checked: Eleventy 3.1 with `@fec/eleventy-plugin-remark` 4.0, a real build.

## Other tools

VitePress renders markdown with markdown-it, not remark, so this plugin does not apply. Its documentation describes GitHub-style alerts; that was read, not built. Gatsby and Hugo are not covered here because no build was run for them.

## Next steps

- [Sanitizing](../../guides/sanitizing/) is required if your site runs `rehype-sanitize`.
- [Theming and tokens](../../guides/theming/) loads a look and sets colors.
