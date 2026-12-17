// Text the gallery and the note and look pages show next to a rendered note: the markdown
// that produced it and the line that loads the look. The same markdown is rendered, so
// the snippet and the aside cannot drift apart.

/**
 * Markdown for one sample: the `[!type]` marker with the sample title, then the body as
 * a quote. Blank body lines stay in the quote as a bare `>`.
 * @param {string} type
 * @param {{ title: string, body: string }} sample
 */
export function sampleMarkdown(type, { title, body }) {
  const quoted = body.split('\n').map((line) => (line === '' ? '>' : `> ${line}`));
  return [`> [!${type}] ${title}`, ...quoted].join('\n');
}

/**
 * The import that loads a look's stylesheet, or null for `tint`, which is the default
 * look and lives in the core stylesheet.
 * @param {string} look
 */
export function importLine(look) {
  return look === 'tint' ? null : `import 'remark-notes-plugin/looks/${look}.css'`;
}
