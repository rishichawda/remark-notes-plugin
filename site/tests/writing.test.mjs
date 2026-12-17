// Mechanical checks of the writing rules in the docs design (see the style notes there):
// every page opens with a lead sentence, headings are sentence case and carry no link, no
// paragraph runs past five sentences, and the Start and Guides pages end with "Next steps".
// Judgement calls (is the lead useful?) stay with a human reader.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = fileURLToPath(new URL('..', import.meta.url));
const docsDir = join(siteDir, 'src/content/docs');
const properNouns = new Set(JSON.parse(readFileSync(new URL('../src/data/proper-nouns.json', import.meta.url), 'utf8')));

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? files(full) : /\.mdx?$/.test(entry.name) ? [full] : [];
  });
}

/** Front matter title and body blocks, with code fences, tables, imports and components removed. */
function parse(file) {
  const raw = readFileSync(file, 'utf8');
  const [, front, rest] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const title = front.match(/^title:\s*(.+)$/m)[1];
  const lines = rest.split('\n').filter((line) => !/^import .* from /.test(line));
  const blocks = [];
  let fenced = false;
  let current = [];
  const flush = () => {
    if (current.length) blocks.push(current.join('\n'));
    current = [];
  };
  for (const line of lines) {
    if (/^```/.test(line)) {
      flush();
      fenced = !fenced;
      blocks.push('```');
      continue;
    }
    if (fenced) continue;
    if (line.trim() === '') flush();
    else current.push(line);
  }
  flush();
  return { title, blocks: blocks.filter((b) => b !== '```' || true) };
}

const pages = files(docsDir).map((file) => ({ file, name: relative(docsDir, file), ...parse(file) }));

test('writing: every page opens with a lead paragraph that stands on its own', () => {
  for (const { name, blocks } of pages) {
    const first = blocks[0] ?? '';
    assert.ok(!/^(#|```|\||>|[-*]|\d+\.|<)/.test(first), `${name}: opens with "${first.slice(0, 30)}", not a paragraph`);
    assert.ok(!/:\s*$/.test(first), `${name}: the lead ends with a colon, so it leans on what follows`);
  }
});

test('writing: headings are sentence case and carry no link', () => {
  for (const { name, title, blocks } of pages) {
    const headings = [title, ...blocks.filter((b) => /^#{2,4} /.test(b)).map((b) => b.replace(/^#{2,4} /, ''))];
    for (const heading of headings) {
      assert.ok(!/\[[^\]]*\]\(/.test(heading), `${name}: link inside heading "${heading}"`);
      const words = heading.replace(/`[^`]*`/g, '').split(/\s+/).filter(Boolean).slice(1);
      for (const word of words) {
        const bare = word.replace(/[^A-Za-z.]/g, '');
        if (/^[A-Z]/.test(bare) && !properNouns.has(bare)) assert.fail(`${name}: "${heading}" capitalises "${word}"`);
      }
    }
  }
});

test('writing: no paragraph runs past five sentences', () => {
  for (const { name, blocks } of pages) {
    for (const block of blocks) {
      if (/^(#|```|\||>|[-*]|\d+\.|<)/.test(block)) continue;
      const text = block.replace(/`[^`]*`/g, 'x').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
      const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z])/).length;
      assert.ok(sentences <= 5, `${name}: a paragraph has ${sentences} sentences: "${block.slice(0, 50)}"`);
    }
  }
});

test('writing: Start and Guides pages end with a "Next steps" section that links onward', () => {
  for (const { name, blocks } of pages.filter((p) => /^(start|guides)\//.test(p.name))) {
    const index = blocks.findLastIndex((b) => /^## Next steps$/.test(b));
    assert.ok(index >= 0, `${name}: no "Next steps" section`);
    const after = blocks.slice(index + 1).join('\n');
    assert.match(after, /\]\([^)]+\)/, `${name}: "Next steps" has no link`);
    assert.equal(blocks.slice(0, index).findLastIndex((b) => /^## Next steps$/.test(b)), -1);
    assert.ok(blocks.slice(index + 1).every((b) => !/^## /.test(b)), `${name}: "Next steps" is not the last section`);
  }
});

test('writing: a heading or code fence never touches the paragraph above it', () => {
  for (const file of files(docsDir)) {
    const lines = readFileSync(file, 'utf8').split('\n');
    let fenced = false;
    lines.forEach((line, i) => {
      if (/^```/.test(line)) {
        if (!fenced && i > 0 && lines[i - 1].trim() !== '' && !/^(\s|[-*|>]|\d+\.)/.test(lines[i - 1])) assert.fail(`${relative(docsDir, file)}:${i + 1}: code fence directly under text`);
        fenced = !fenced;
        return;
      }
      if (fenced) return;
      if (/^#{2,4} /.test(line) && i > 0 && lines[i - 1].trim() !== '') assert.fail(`${relative(docsDir, file)}:${i + 1}: heading directly under text`);
    });
  }
});
