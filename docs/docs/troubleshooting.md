---
title: Troubleshooting
---

<span class="handwritten pageKicker">when it breaks</span>

# Troubleshooting

## Installation issues

**`Cannot find module 'remark-notes-plugin'`** — reinstall (`npm install remark-notes-plugin`) or clear your package manager's cache.

**Type definitions not found** — the package ships its own types. Check your `tsconfig.json` has:
```json
{ "compilerOptions": { "moduleResolution": "node", "esModuleInterop": true } }
```

## Styles not appearing

- You set `injectStyles: false` and forgot to import the CSS: `import 'remark-notes-plugin/styles.css'`.
- Your bundler isn't picking up the CSS import — most bundlers (Vite, Webpack) handle this automatically; check your config if not.
- You set `variant` but did not import the look's stylesheet (`import 'remark-notes-plugin/looks/band.css'`). Without it the note shows the default look. Looks are never injected automatically.
- Your own rules do not apply. The plugin's rules are in `@layer remark-notes` at zero specificity, so a plain unlayered selector wins in any load order. If it does not, another layered stylesheet may be ahead of it: declare the order yourself (`@layer base, remark-notes, overrides;`) or see [Customization](./customization#overriding-styles).
- Your CSS still targets `blockquote.remark-note` from 2.x. Notes are `<aside>` elements now; use `.remark-note` or `[data-remark-note]`.

## Dark mode not working

Notes follow `prefers-color-scheme`, and also a `data-theme="dark"` attribute or a `dark` class on any ancestor. `data-theme="light"` overrides a dark OS preference. If your site's toggle sets something else (for example `data-mode`), add the attribute or class the plugin reads, or override the palette tokens under your own selector:

```css
[data-mode='dark'] [data-remark-note] {
  color-scheme: dark;
}
```

See [Customization → Dark mode](./customization#dark-mode).

## Build errors

**`ReferenceError: document is not defined` / `TypeError: fs.readFileSync is not a function`** during SSR — you're importing a server-side build in a browser context, or vice versa. For Vite, add the package to `ssr.noExternal` in your config.

**Next.js / Astro build fails on MDX** — double-check your `remarkPlugins` config matches [Framework Integration](./frameworks). Setting `injectStyles: false` and importing CSS manually often resolves SSR-specific failures.

## Notes not transforming

Checklist:
1. Syntax must be `> [!type]` on its own line, immediately followed by `>` content lines — not `> [type]` or `!type`.
2. The type must be one of `note`, `tip`, `important`, `warning`, `quote`, `bonus` or an alias (`info`, `hint`, `caution`, `attention`, `danger`, `error`, `cite`), case-insensitive.
3. A marker directly followed by `-` or `+` (`[!tip]-`) is reserved for folding and is left as a blockquote.
4. `remarkNotes` must run after `remarkParse` and before `remarkRehype` in your pipeline.
5. In MDX, a code block inside a note needs a blank `>` line before the fence, and any component used inside a note must be imported at the top of the file.

**Unknown types are silently ignored — this is intentional.** `> [!danger-zone]` is left as a plain, untransformed blockquote. No error, no console warning. The 6 types and their aliases are fixed; adding another requires forking the plugin.

## Framework-specific gotchas

- **Gatsby** — GraphQL queries against MDX content work normally; the plugin only affects rendering, not the content schema.
- **Docusaurus** — its built-in `:::note`/`:::tip` admonitions use different syntax than `> [!note]` and don't conflict, but avoid mixing both styles on the same page for consistency.
- **VitePress** — uses markdown-it, not remark, by default. You must bridge it explicitly with `md.use(remarkNotes)` — see the VitePress tab on [Framework Integration](./frameworks).

Still stuck? [Open an issue](https://github.com/rishichawda/remark-notes-plugin/issues).
