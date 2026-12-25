# Changelog

All notable changes to remark-notes-plugin. The newest release is first. Each release is added here when it is published on GitHub, from its release notes.

<!-- releases -->

## 3.3.0 - Unreleased

### Changed

- **Default titles are capitalized.** A note with no title of its own shows `Note`, `Tip`, `Important`, `Warning`, `Quote` or `Bonus`, where it showed the lowercase word before. This changes the HTML output. Inline titles and `titles` values are written as you give them.

### Added

- **Your own note types.** The `types` option adds markers such as `[!success]`, each with an optional title, icon and aliases. A type without CSS of its own is gray.
- `createRemarkNotesSanitizeSchema({ types })` builds the `rehype-sanitize` schema for those types.
- The `withastro` keyword, for the Astro integrations directory.

### Documentation

- How to use the stylesheet with Tailwind CSS and Tailwind Typography.

## 3.2.0 - 2026-12-24

### Changed

- **Note text follows the page.** A note takes the text size of the text around it and follows the reader's browser font size. Before, each look used its own pixel size. On a page with 16px text most notes grow by 1px; `terminal` is 14px.
- **One scale in every look.** Titles, icons and spacing are relative to the note's text size.
- **`quote`** body text is the same size as the other types. ([#37](https://github.com/rishichawda/remark-notes-plugin/issues/37))
- Headings inside a note are capped, so they no longer outrank the title.
- The page's size now also applies to a note inside a list inside a note, without shrinking twice.
- **Line height.** Note text uses 1.6 in every look. Before, it was 1.55 or 1.62.
- On a 16px page, `eyebrow` text is 0.5px smaller, `layered` 0.5px larger, and `marginalia` is unchanged.

### Added

- `--rn-font-size` sets the text size of a whole note. `0.9375rem` gives the previous default size on a 16px page.

### Fixed

- A note written directly inside a note is now converted.
- The `quote` icon and title, and the `warning` and `important` headers, no longer style notes nested inside them.
- In `terminal`, code inside a note is now the same size as the text around it, instead of shrinking a second time.
- A dark theme hook (`data-theme="dark"` or a `dark` class) inside a `data-theme="light"` element now makes its notes dark.

### Documentation

- The playground no longer renders `javascript:` links.
- The npm page shows one set of README images, the light one.

## 3.1.1 - 2026-12-23

### Fixed

- **terminal**: the text is no longer capped at 72ch. It fills the width of the note, as in the other looks, so the frame and the text end together. The host page sets the line length. ([#35](https://github.com/rishichawda/remark-notes-plugin/issues/35))

## 3.1.0 - 2026-12-21

A visual refinement of all six note types and all ten looks. Markup, options, exports and token names are unchanged. Default values of some tokens, one icon and the cascade layer list are not, so read **API changes** below before you upgrade.

### Changed

#### Types

- **One lightness ladder.** Every type now sits on one OKLCH lightness ladder per color scheme, so no type is louder or quieter than another by accident. Severity shows as weight, not hue: tint and border strength, and icon stroke, grow from `note` to `warning`.
- **New palette.** All rule and title colors changed. See [Tokens](https://rishichawda.github.io/remark-notes-plugin/reference/tokens/) for the values.
- **Tint and border strength.** `note` and `quote` 6% tint, 18% border. `tip` and `bonus` 8% and 22%. `important` 10% and 30%. `warning` 12% and 48%.
- **Icon stroke.** `important` 1.95, `warning` 2.2, the rest 1.75.
- **Ink on solid fills** (the warning header in `band` and `pill`, the label in `neo`) is black (`#0b0b0d`) for every type. White on the lighter amber would be 3.16:1; black is 6.22:1.
- **`quote` is a voice, not a status.** Its icon is two solid quotation marks, the body is 16px with a 1.62 line height, and the title is the page ink at 70% in the looks that color the title (`tint`, `marginalia`, `layered`, `gradient`, `glass`, `eyebrow`).
- **Line breaks.** Note content uses `text-wrap: pretty` and titles use `balance` where the browser supports them.

#### Looks

- **tint**: 14px padding above and below, so the padding is even.
- **band**: border strength steps 30, 36, 50 and 75% by severity. The header tint follows each type's own tint. Title tracking is `.06em`.
- **pill**: the thread beside the body is gone. The body sits 12px in from the edge. The pill tint follows each type's own tint.
- **terminal**: frames are dashed for `note`, `tip`, `quote` and `bonus`, solid for `important` and a double rule for `warning`. The text is capped at 72ch.
- **marginalia**: the top rule is 2px, 3px for `important` and 4px for `warning`. The icon is 28px.
- **layered**: the wash follows each type's own tint. Both shadows are tinted by the note color.
- **eyebrow**: more room on the right, and a smaller, fainter watermark. The `quote` watermark follows the new icon.
- **neo**: shadow offsets step 4, 4, 4, 6 and 8px by severity. The header tilt is removed for `important` and `warning`.
- **gradient**: the second hue is computed from the note color (38 degrees away, 30 the other way for `warning`) instead of fixed per type. The border is 1px (it was 2px).
- **glass**: a more opaque fill, `blur(14px) saturate(1.3)`, and an extra inset edge.

#### Documentation

The Tokens, Accessibility, Theming and Choosing a look pages describe the new values, the new cascade sublayer and the `gradient` fallback.

### API changes

Nothing changes in the plugin options (`titles`, `variant`, `icons`, `classPrefix`), the exports (`remark-notes-plugin`, `/browser`, `remarkNotesSanitizeSchema`), the markers and aliases, the `data-remark-note`, `data-variant` and `data-remark-part` attributes, the class names, or the names of the `--rn-*` tokens and look files.

What does change:

1. **New cascade sublayer.** `@layer remark-notes` now orders its sublayers as `core, looks, types, modes`. The `types` layer holds rules that must hold in every look: the icon stroke for `important` and `warning`, and the `quote` icon, body and title. If you declare the sublayer order yourself, add `types` between `looks` and `modes`. Rules you add to `remark-notes.looks` for those properties are now beaten by `remark-notes.types`. Unlayered rules still beat every sublayer, so most sites need no change. Each look file declares the new order itself, so a look still imports on its own.
2. **Default token values changed.** The default for these tokens is different, per type: `--rn-light-rule`, `--rn-light-text`, `--rn-dark-rule`, `--rn-dark-text`, `--rn-border-mix`, `--rn-bg-mix` and `--rn-icon-sw`. `--rn-light-on-rule` is now `#0b0b0d` for `important`, `warning` and `quote`, where it was white. If your look relied on white ink on a solid fill, set `--rn-light-on-rule` on the note.
3. **The default `quote` icon is one path.** It was two (`body` and `mark`). It is now one filled `body` path with an empty `mark`, so the `<svg>` holds one `<path>`. The `icons` option is unchanged: pass your own `body` and optional `mark`, and they replace the built-in icon as before. CSS that targets the second path of the quote icon no longer matches.
4. **`pill` has no thread.** The left border on the body is gone. A rule of yours that restyles the border of `[data-remark-part="content"]` in the `pill` look has nothing to restyle.
5. **`gradient` needs relative color syntax for the two-hue border, and its border is 1px.** Browsers without it, or without `oklch` gradients, keep a solid border. A custom `--rn-rule` now moves both ends of the gradient, where before it moved only the start.
6. **`terminal` content has a maximum width of 72ch.**

### Upgrading

No change is required for most sites. Check these:

- You set `--rn-*` tokens on the note or an ancestor: your values still win. Your page will look different only where you relied on a default.
- You declare `@layer remark-notes.core, remark-notes.looks, remark-notes.modes` yourself: add `remark-notes.types` before `remark-notes.modes`.
- You use `icons` to replace the `quote` icon: nothing changes.
- You screenshot notes in tests: update the baselines.

### Accessibility and browser support

- Title text on its tint has a contrast of at least 5.7:1 in light mode and 7.6:1 in dark mode, measured on a white page and a `#1b1b1f` page with the default look.
- Forced colors and print behave as in 3.0.0 in every look: forced colors keep a border in a system color, and print drops the tint and keeps the border.
- Notes fit a 320px wide screen in every look.
- Notes work in current Chrome, Safari and Firefox. VoiceOver reads the title, then the text, as in 3.0.0.
- The browser floor is unchanged. `text-wrap` is ignored where it is unsupported, and the `gradient` look keeps a solid border where relative color syntax is missing.

## 3.0.0 - 2026-12-17

### Breaking changes

- Notes render as `<aside role="note">` instead of `<blockquote>`.
- Text after the marker on the same line is the title, not body text.
- A marker directly followed by `-` or `+` (`[!tip]-`) is no longer a note. It is reserved for folding, and the blockquote is left untouched.
- `warning` is a new type. `important` is purple instead of amber. `quote` and `bonus` have new colors and every type has a new icon.
- The stylesheet ships in `@layer remark-notes` at zero specificity, with `--rn-*` custom properties. `--rn-accent` is gone, replaced by `--rn-rule` and `--rn-text` and the per-type tokens.
- The stylesheet selects `data-remark-note` and `data-remark-part`, not class names, so `classPrefix` only renames the classes.
- Dark mode follows `prefers-color-scheme`, and `data-theme` or a `dark` class on any ancestor.
- `hast-util-sanitize` is a new runtime dependency.

See [Upgrading from 2.x](https://rishichawda.github.io/remark-notes-plugin/start/upgrading/) for what to do about each.

### Added

- Inline titles: `> [!tip] Pro tip`.
- Aliases: `info`, `hint`, `caution`, `attention`, `danger`, `error` and `cite`. In 2.x these markers left a plain blockquote.
- The `titles`, `variant` and `icons` options.
- Ten looks: `tint` in the core stylesheet and nine opt-in stylesheets under `remark-notes-plugin/looks/`.
- `remarkNotesSanitizeSchema`, for use with `rehype-sanitize`.
- The `remark-notes-plugin/browser` entry.
- Forced-colors and print rules.

### Fixed

- The injected stylesheet could read as the text `undefined` when a loader such as jiti wrapped the module.
- The core stylesheet is now injected into every document. A processor reused across documents used to inject it into the first only.
- The note's icon node now has a `children` array, so tools that walk the tree and read `children.length`, such as `remark-unwrap-images` in Gatsby, no longer fail.

## 2.1.0 - 2026-09-11

### What's Changed
* Redesign default note styles and docs site (visual + content + IA overhaul) by @rishichawda in https://github.com/rishichawda/remark-notes-plugin/pull/24

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/compare/2.0.1...v2.1.0

## 2.0.1 - 2026-04-11

### What's Changed
* Bump mdast-util-to-hast from 13.2.0 to 13.2.1 by @dependabot[bot] in https://github.com/rishichawda/remark-notes-plugin/pull/10

### New Contributors
* @dependabot[bot] made their first contribution in https://github.com/rishichawda/remark-notes-plugin/pull/11

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/compare/2.0.0...2.0.1

## 2.0.0 - 2025-10-06

### What's Changed
* major improvements by @rishichawda in https://github.com/rishichawda/remark-notes-plugin/pull/3
  - refactored the plugin to use markdown and hypertext ASTs instead of html templates. this should help this plugin integrate better with the ecosystem as compared to before.
  - added configuration options for control over styles (`injectStyles` and `classPrefix`).
  - added validations and tests.
* update docusaurus pages by @rishichawda in https://github.com/rishichawda/remark-notes-plugin/pull/4
  - docusaurus was not using the plugin from main. updated the configuration. this also validated the plugin for mdx processors.

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/compare/1.0.2...2.0.0

## 1.0.2 - 2025-04-16

### What's Changed
* Update tip notes color to green by @rishichawda in https://github.com/rishichawda/remark-notes-plugin/pull/1

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/compare/1.0.1...1.0.2

## 1.0.1 - 2025-04-04

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/compare/1.0.0...1.0.1

## 1.0.0 - 2025-04-04

First release of the package. 

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/commits/1.0.0
