---
title: Folding
description: Make a note fold with a - or + after its marker, with no script.
---

Add a sign right after the marker to let readers open and close a note. `-` starts closed and `+` starts open.

```markdown
> [!tip]- Show the answer
> The answer is 42.

> [!caution]+ Read before deleting
> Deleting a release removes its files.
```

> [!tip]- Try it
> This note is closed until you open it.

## Rules

- A title can follow the sign. Without one, the header shows the default title.
- A note with no body renders as a plain note, because there is nothing to hide.
- A link in a foldable title renders as its text, so the header stays a single control.
- A doubled sign, such as `[!tip]--`, is not a marker. The blockquote stays as written.
- Folding works for built-in types and [custom types](../custom-types/).

## Markup

The note stays an `<aside role="note">`. Inside it, a `<details>` element holds the header as its `<summary>`, followed by the content. No script is involved.

```html
<aside class="remark-note remark-note-tip" role="note" data-remark-note="tip">
  <details>
    <summary class="remark-note-header" data-remark-part="header">…</summary>
    <div class="remark-note-content" data-remark-part="content">…</div>
  </details>
</aside>
```

## Keyboard and print

Tab moves to the header, and Enter or Space opens or closes the note. The header shows a chevron at its end and a focus ring.

Print shows the content of closed notes in browsers that support `::details-content`. Older browsers print only the header.

## Next steps

- [Parts](../../reference/parts/) lists the attributes to style.
- [Next.js](../../frameworks/nextjs/#folding-notes-in-nextra) covers the setting that folding needs in Nextra.
- [Sanitizing](../sanitizing/) keeps folding notes when you use `rehype-sanitize`.
