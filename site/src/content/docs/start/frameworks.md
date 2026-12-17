---
title: Frameworks
description: Add remark-notes-plugin to unified, Docusaurus, Astro, Next.js and Eleventy, and what was and was not checked for each.
---

Add the plugin to the markdown pipeline of your framework. Each section gives the setup and says what was built to check it. A setup marked "not checked" describes how the framework takes remark plugins and was not run. Firefox and screen readers were not part of any check.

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

Next.js has no markdown pipeline of its own here, so the setup depends on your docs framework. Two were built: Fumadocs and Nextra. Where you process markdown yourself, for example in a server component, use the [unified](#unified) setup.

### Fumadocs

Give the plugin to the docs collection through `mdxOptions.remarkPlugins`. In `fumadocs-mdx` 16.1.4, `defineDocs` comes from `fumadocs-mdx/macro`:

```javascript
import remarkNotes from 'remark-notes-plugin'

defineDocs({
  docs: { mdxOptions: { remarkPlugins: [remarkNotes] } },
})
```

Checked: Fumadocs 17 (`fumadocs-mdx` 16) on Next.js 16.5, a real build with the plugin given through that option. The snippet is a fragment and was not built in exactly this form.

### Nextra

Give the plugin to `nextra()` through `mdxOptions.remarkPlugins`:

```javascript
// next.config.mjs
import nextra from 'nextra'
import remarkNotes from 'remark-notes-plugin'

const withNextra = nextra({
  mdxOptions: { remarkPlugins: [remarkNotes] },
})

export default withNextra({})
```

Checked: Nextra 4.6 on Next.js 15.5 with `zod@4.1.12` pinned, a real build with the plugin given through that option. With `zod@4.6.7`, the then-current release, the Nextra layout failed to render with and without this plugin. Nextra on Next.js 16.5 with the pin was not tested. The file was not built in exactly this form.

The Fumadocs and Nextra builds ran against a pre-release build of 3.0 and were not repeated with the final package. Not checked: `@next/mdx` and the other Next.js MDX setups.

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
