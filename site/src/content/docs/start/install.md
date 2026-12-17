---
title: Install
description: Install remark-notes-plugin and see what the package contains.
---

Install the package with npm. It is ESM, ships its own TypeScript types and was tested on Node.js 22 and 24.

```bash
npm install remark-notes-plugin
```

## What the package exports

| Import | What it is |
|---|---|
| `remark-notes-plugin` | The plugin. Injects the default stylesheet as a `<style>` element once per document. |
| `remark-notes-plugin/browser` | The same plugin without style injection and without Node built-ins, for code that runs in a browser. |
| `remark-notes-plugin/styles.css` | The default stylesheet, for when you turn off injection with `injectStyles: false`. |
| `remark-notes-plugin/looks/<name>.css` | One opt-in look: `layered`, `marginalia`, `eyebrow`, `band`, `pill`, `neo`, `terminal`, `gradient` or `glass`. |

The package also exports the `remarkNotesSanitizeSchema` value and the types `RemarkNotesOptions`, `NoteVariant` and `ValidNoteType`.

## Using it from CommonJS

The package is ESM. A plain `require('remark-notes-plugin')` returns the module namespace, so read the default export:

```javascript
const remarkNotes = require('remark-notes-plugin').default
```

## Next steps

- [Quickstart](../quickstart/) turns a markdown string into a note.
- [Frameworks](../frameworks/) wires the plugin into your site.
