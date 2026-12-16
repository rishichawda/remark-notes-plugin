import { createRenderer } from './create-renderer'

// The plugin reads its own stylesheet from disk next to its code. This site installs the
// plugin as a linked package (`portal:..`), which lives outside node_modules, so Vite treats
// it as source and bundles it into the page chunks. There that path points at the wrong
// folder and the build fails with ENOENT on the stylesheet. A name Vite cannot see keeps the
// import at run time, so Node loads the package as it does when astro.config.mjs loads it.
// A normal install (a real copy in node_modules, as a consumer has) builds without this
// workaround, in the same Astro version (checked by the reviewer, not by this site's build).
const name = 'remark-notes-plugin'
const { default: remarkNotes } = (await import(/* @vite-ignore */ name)) as typeof import('remark-notes-plugin')

export const renderNotes = createRenderer(remarkNotes)
