# Changelog

All notable changes to remark-notes-plugin. The newest release is first. Each release is added here when it is published on GitHub, from its release notes.

<!-- releases -->

## 3.0.0 - Unreleased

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

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/compare/1.0.2...v2.0.0

## 1.0.2 - 2025-04-16

### What's Changed
* Update tip notes color to green by @rishichawda in https://github.com/rishichawda/remark-notes-plugin/pull/1

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/compare/1.0.1...1.0.2

## 1.0.1 - 2025-04-04

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/compare/1.0.0...1.0.1

## 1.0.0 - 2025-04-04

First release of the package. 

**Full Changelog**: https://github.com/rishichawda/remark-notes-plugin/commits/1.0.0
