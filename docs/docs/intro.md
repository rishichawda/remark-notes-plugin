---
title: Introduction
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

<span class="handwritten pageKicker">the basics</span>

# Introduction

`remark-notes-plugin` turns markdown blockquotes into styled note components.

```markdown
> [!tip] Pro tip
> Share best practices with your readers.
```

```html
<aside class="remark-note remark-note-tip" role="note" data-remark-note="tip">
  <div class="remark-note-header" data-remark-part="header">
    <span class="remark-note-icon" data-remark-part="icon"><!-- SVG icon --></span>
    <span class="remark-note-title" data-remark-part="title">Pro tip</span>
  </div>
  <div class="remark-note-content" data-remark-part="content">
    <p>Share best practices with your readers.</p>
  </div>
</aside>
```

## Install

```bash
npm install remark-notes-plugin
# or: yarn add remark-notes-plugin
# or: pnpm add remark-notes-plugin
```

Requires remark v13+ and Node.js v22+.

## Usage

Wire the plugin in wherever your project already processes markdown:

<Tabs groupId="framework">
<TabItem value="nextjs" label="Next.js">

```javascript
// next.config.mjs
import createMDX from '@next/mdx';
import remarkNotes from 'remark-notes-plugin';

const withMDX = createMDX({
  options: { remarkPlugins: [remarkNotes] },
});

export default withMDX({
  pageExtensions: ['js', 'jsx', 'md', 'mdx', 'ts', 'tsx'],
});
```

</TabItem>
<TabItem value="astro" label="Astro">

```javascript
// astro.config.mjs
import { defineConfig } from 'astro/config';
import remarkNotes from 'remark-notes-plugin';

export default defineConfig({
  markdown: {
    remarkPlugins: [remarkNotes],
  },
});
```

</TabItem>
<TabItem value="gatsby" label="Gatsby">

```bash
npm install remark-notes-plugin gatsby-plugin-mdx
```

```javascript
// gatsby-config.js
module.exports = {
  plugins: [
    {
      resolve: 'gatsby-plugin-mdx',
      options: {
        extensions: ['.mdx', '.md'],
        mdxOptions: {
          remarkPlugins: [require('remark-notes-plugin').default],
        },
      },
    },
  ],
};
```

</TabItem>
<TabItem value="docusaurus" label="Docusaurus">

```javascript
// docusaurus.config.js
import remarkNotes from 'remark-notes-plugin';

const config = {
  presets: [
    ['classic', {
      docs: { remarkPlugins: [remarkNotes] },
    }],
  ],
};
```

</TabItem>
<TabItem value="vitepress" label="VitePress">

```typescript
// .vitepress/config.ts
import { defineConfig } from 'vitepress';
import remarkNotes from 'remark-notes-plugin';

export default defineConfig({
  markdown: {
    config: (md) => {
      md.use(remarkNotes);
    },
  },
});
```

VitePress uses markdown-it, not remark, by default — the `md.use()` call above bridges the two.

</TabItem>
<TabItem value="eleventy" label="Eleventy (11ty)">

```bash
npm install @fec/eleventy-plugin-remark remark-notes-plugin
```

```javascript
// .eleventy.js
const eleventyRemark = require('@fec/eleventy-plugin-remark');
const remarkNotes = require('remark-notes-plugin').default;

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(eleventyRemark, {
    plugins: [remarkNotes],
  });
};
```

</TabItem>
<TabItem value="hugo" label="Hugo">

Hugo doesn't run remark natively. Preprocess your markdown before Hugo builds:

```javascript
// scripts/process-markdown.js
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkNotes from 'remark-notes-plugin';
import remarkStringify from 'remark-stringify';
import { readFileSync, writeFileSync } from 'fs';
import { glob } from 'glob';

for (const filepath of glob.sync('content/**/*.md')) {
  const content = readFileSync(filepath, 'utf-8');
  const result = await unified()
    .use(remarkParse)
    .use(remarkNotes, { injectStyles: false })
    .use(remarkStringify)
    .process(content);
  writeFileSync(filepath, result.toString());
}
```

</TabItem>
<TabItem value="vanilla" label="Vanilla unified/remark">

```javascript
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkNotes from 'remark-notes-plugin';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';

const html = await unified()
  .use(remarkParse)
  .use(remarkNotes)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeStringify, { allowDangerousHtml: true })
  .process(markdown);
```

</TabItem>
</Tabs>

Styles inject automatically — no CSS import needed. To control that, see [Customization](./customization).

Every framework here has more detail — alternate routers, extra config options, Hugo's build wiring — on [Framework Integration](./frameworks).

## The 6 note types

```markdown
> [!note]
> Perfect for general information and helpful context.

> [!tip]
> Share best practices and pro tips with your readers.

> [!important]
> Highlight critical information that demands attention.

> [!warning]
> Flag risks and behavior that breaks existing setups.

> [!quote]
> Showcase quotes and testimonials beautifully.

> [!bonus]
> Add extra value with advanced techniques.
```

- **note** — general information and context
- **tip** — best practices and suggestions
- **important** — critical information that demands attention
- **warning** — risks and breaking behavior
- **quote** — quotations and testimonials
- **bonus** — extra, optional value

Markers are case-insensitive. `info`, `hint`, `caution`, `attention`, `danger`, `error` and `cite` are aliases for `note`, `tip`, `warning` and `quote` (see the [API Reference](./api-reference#validnotetype)).

## Titles

Text after the marker on the same line is the title and can contain inline markdown:

```markdown
> [!warning] Breaks **existing** configs
> The body starts on the next line.
```

Without one, the title is the type name. The `titles` option sets a default per type, for example to translate them.

## Looks

The default look is a soft tinted card. Nine more ship as opt-in stylesheets. See [Customization → Looks](./customization#looks).

## Upgrading from 2.x

> [!warning] Breaking changes
> 3.0 changes the markup and the stylesheet. Check your own CSS against this list.

- Notes render as `<aside role="note">`, not `<blockquote>`. CSS that targets `blockquote.remark-note` must target `.remark-note` or `[data-remark-note]`.
- Text after the marker on the same line is the title. It was body text before.
- `warning` is a new type, so `> [!warning]` is now a note and no longer a plain blockquote.
- `important` is purple, `quote` and `bonus` have new colors, and every type has a new icon.
- `--rn-accent` is gone. Use `--rn-rule` and `--rn-text` (see [Customization](./customization#theming-with-custom-properties)).
- The stylesheet selects `data-remark-note` and `data-remark-part`, not `[class*="remark-note"]`, so `classPrefix` only renames the classes.
- The CSS is in `@layer remark-notes` at zero specificity, so your own unlayered rules win in any load order.
- `hast-util-sanitize` is a new runtime dependency.
