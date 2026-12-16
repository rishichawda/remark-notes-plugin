import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ratio, checkPairs, resolveTokens, composite, mixOklab } from '../scripts/contrast.mjs';

const TYPES = ['note', 'tip', 'important', 'warning', 'quote', 'bonus'];

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('ratio: black on white is 21', () => {
  assert.equal(ratio('#000000', '#ffffff'), 21);
});

test('ratio: #767676 on white is about 4.54', () => {
  assert.ok(Math.abs(ratio('#767676', '#ffffff') - 4.54) < 0.01);
});

test('ratio: is symmetric and accepts three-digit hex', () => {
  assert.equal(ratio('#fff', '#000'), 21);
  assert.equal(ratio('#000', '#fff'), 21);
});

test('composite: 50% black over white is #808080, 0 and 1 are the endpoints', () => {
  assert.equal(composite('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(composite('#ff0000', '#ffffff', 0), '#ffffff');
  assert.equal(composite('#ff0000', '#ffffff', 1), '#ff0000');
});

test('composite: matches what Chrome paints for a rule color mixed with transparent over the page', () => {
  // Pixels read from Chrome: color-mix(in oklab, <rule> N%, transparent) over the page.
  assert.equal(composite('#a26209', '#ffffff', 0.11), '#f5eee4');
  assert.equal(composite('#a6aac5', '#16171f', 0.08), '#22232c');
});

test('mixOklab: 50% black with white is #636363 (what color-mix in oklab gives)', () => {
  assert.equal(mixOklab('#000000', 0.5, '#ffffff'), '#636363');
  assert.equal(mixOklab('#123456', 1, '#ffffff'), '#123456');
  assert.equal(mixOklab('#123456', 0, '#ffffff'), '#ffffff');
});

test('mixOklab: matches what Chrome paints for color-mix(in oklab, accent 14%, page)', () => {
  assert.equal(mixOklab('#904baf', 0.14, '#ffffff'), '#efe5f5');
  assert.equal(mixOklab('#ca8fe7', 0.14, '#16171f'), '#2c2637');
});

test('checkPairs: reads a mixed surface and its percentage from the css', () => {
  const css = `:root { --fg: #000000; --c: #ffffff; --page: #000000; --amt: 10%; }`;
  const bg = { kind: 'tint', color: '--c', over: '--page', amount: '--amt' };
  const pair = { fg: '--fg', bg, scheme: 'light', min: 1.3 };
  // 10% white over black is #1a1a1a: black on it is 1.21, under 1.3.
  assert.equal(checkPairs(css, [pair]).length, 1);
  // Changing the percentage in the css changes the result.
  assert.deepEqual(checkPairs(css.replace('10%', '30%'), [pair]), []);
  const mix = { ...pair, bg: { ...bg, kind: 'mix' } };
  assert.deepEqual(checkPairs(css.replace('10%', '50%'), [mix]), []);
});

test('checkPairs: a mixed surface with a missing or non-percent amount throws', () => {
  const css = `:root { --fg: #000000; --c: #ffffff; --page: #000000; --amt: 3px; }`;
  const bg = { kind: 'tint', color: '--c', over: '--page', amount: '--amt' };
  assert.throws(() => checkPairs(css, [{ fg: '--fg', bg, scheme: 'light' }]), /--amt/);
  assert.throws(() => checkPairs(css, [{ fg: '--fg', bg: { ...bg, amount: '--nope' }, scheme: 'light' }]), /--nope/);
  assert.throws(() => checkPairs(css, [{ fg: '--fg', bg: { ...bg, kind: 'other', amount: '--amt' }, scheme: 'light' }]), /other/);
});

test('checkPairs: returns the failing pair when ratio is under min', () => {
  const css = ':root { --fg: #767676; --bg: #ffffff; }';
  const pair = { fg: '--fg', bg: '--bg', scheme: 'light', min: 4.6 };
  const failures = checkPairs(css, [pair]);
  assert.equal(failures.length, 1);
  assert.equal(failures[0].pair, pair);
  assert.ok(Math.abs(failures[0].ratio - 4.54) < 0.01);
});

test('checkPairs: returns nothing when every pair meets min (default 4.5)', () => {
  const css = ':root { --fg: #767676; --bg: #ffffff; }';
  assert.deepEqual(checkPairs(css, [{ fg: '--fg', bg: '--bg', scheme: 'light' }]), []);
});

test('checkPairs: dark resolves dark overrides over root values', () => {
  const css = `:root { --fg: #000000; --bg: #ffffff; }
    [data-theme='dark'] { --fg: #ffffff; --bg: #000000; }`;
  assert.deepEqual(checkPairs(css, [{ fg: '--fg', bg: '--bg', scheme: 'dark' }]), []);
  assert.equal(checkPairs(css, [{ fg: '--bg', bg: '--bg', scheme: 'light', min: 1.5 }]).length, 1);
});

test('checkPairs: follows var() chains', () => {
  const css = ':root { --a: #000000; --b: var(--a); --bg: #ffffff; }';
  assert.deepEqual(checkPairs(css, [{ fg: '--b', bg: '--bg', scheme: 'light' }]), []);
});

test('checkPairs: throws on an unresolved or non-hex token instead of skipping the pair', () => {
  const css = ':root { --fg: #000000; --bg: oklch(1 0 0); }';
  assert.throws(() => checkPairs(css, [{ fg: '--fg', bg: '--missing', scheme: 'light' }]), /--missing/);
  assert.throws(() => checkPairs(css, [{ fg: '--fg', bg: '--bg', scheme: 'light' }]), /--bg/);
});

test('site tokens: every pair in contrast-pairs.json passes AA in light and dark', () => {
  const tokensCss = read('../src/styles/tokens.css');
  const pairs = JSON.parse(read('../src/data/contrast-pairs.json'));
  assert.ok(pairs.length > 0, 'pairs file is empty');
  for (const scheme of ['light', 'dark']) {
    assert.ok(pairs.some((p) => p.scheme === scheme), `no pairs for ${scheme}`);
    for (const type of TYPES) {
      assert.ok(
        pairs.some((p) => p.scheme === scheme && p.fg === `--site-${type}`),
        `${type} hue on page missing for ${scheme}`,
      );
      assert.ok(
        pairs.some((p) => p.scheme === scheme && p.fg === `--site-${type}-on-rule`),
        `${type} on-rule missing for ${scheme}`,
      );
      // The note body and title sit on the rule color mixed over the page.
      for (const fg of [`--site-${type}`, '--site-text', '--site-muted']) {
        assert.ok(
          pairs.some(
            (p) =>
              p.scheme === scheme &&
              p.fg === fg &&
              p.bg?.kind === 'tint' &&
              p.bg.color === `--site-${type}-rule` &&
              p.bg.over === '--site-page' &&
              p.bg.amount === `--site-${type}-tint-mix`,
          ),
          `${fg} on the ${type} note tint missing for ${scheme}`,
        );
      }
    }
    for (const [fg, color, amount] of [
      ['--site-accent', '--site-accent', '--site-accent-low-mix'],
      ['--site-text', '--site-text', '--site-code-mix'],
      ['--site-muted', '--site-text', '--site-code-mix'],
    ]) {
      assert.ok(
        pairs.some(
          (p) =>
            p.scheme === scheme &&
            p.fg === fg &&
            p.bg?.kind === 'mix' &&
            p.bg.color === color &&
            p.bg.over === '--site-page' &&
            p.bg.amount === amount,
        ),
        `${fg} on mix ${color} ${amount} missing for ${scheme}`,
      );
    }
  }
  const failures = checkPairs(tokensCss, pairs);
  assert.deepEqual(
    failures.map((f) => `${f.pair.scheme} ${f.pair.fg} on ${f.pair.bg}: ${f.ratio.toFixed(2)} < ${f.pair.min ?? 4.5}`),
    [],
  );
});

test('site tokens: note hues equal the package values in root styles.css (Ruling A)', () => {
  const tokensCss = read('../src/styles/tokens.css');
  const packageCss = read('../../styles.css');
  const light = resolveTokens(tokensCss, 'light');
  const dark = resolveTokens(tokensCss, 'dark');
  for (const type of TYPES) {
    const block = packageCss.match(new RegExp(`\\[data-remark-note="${type}"\\]\\)\\s*\\{([^}]*)\\}`));
    assert.ok(block, `package block for ${type} not found`);
    const pkg = Object.fromEntries([...block[1].matchAll(/(--rn-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
    const expected = {
      light: { '': pkg['--rn-light-text'], '-rule': pkg['--rn-light-rule'], '-on-rule': pkg['--rn-light-on-rule'] },
      dark: { '': pkg['--rn-dark-text'], '-rule': pkg['--rn-dark-rule'], '-on-rule': pkg['--rn-dark-on-rule'] },
    };
    for (const [suffix, want] of Object.entries(expected.light)) {
      assert.match(want, /^#[0-9a-f]{6}$/i, `package ${type} light${suffix} is not plain hex`);
      assert.equal(light[`--site-${type}${suffix}`].toLowerCase(), want.toLowerCase(), `${type}${suffix} light`);
    }
    for (const [suffix, want] of Object.entries(expected.dark)) {
      assert.match(want, /^#[0-9a-f]{6}$/i, `package ${type} dark${suffix} is not plain hex`);
      assert.equal(dark[`--site-${type}${suffix}`].toLowerCase(), want.toLowerCase(), `${type}${suffix} dark`);
    }
  }
});

test('site tokens: note tint percentages equal the package paint (core default, per-type override)', () => {
  const tokensCss = read('../src/styles/tokens.css');
  const packageCss = read('../../styles.css');
  const tokens = resolveTokens(tokensCss, 'light');
  const core = packageCss.match(/:where\(\[data-remark-note\]\)\s*\{([^}]*)\}/);
  assert.ok(core, 'package core note block not found');
  const defaultMix = core[1].match(/--rn-bg-mix:\s*([\d.]+%)/)?.[1];
  assert.ok(defaultMix, 'package default --rn-bg-mix not found');
  // The package paints: background: color-mix(in oklab, var(--_rn-rule) var(--rn-bg-mix), transparent).
  assert.match(packageCss, /background:\s*color-mix\(in oklab,\s*var\(--_rn-rule\)\s*var\(--rn-bg-mix\),\s*transparent\)/);
  for (const type of TYPES) {
    const block = packageCss.match(new RegExp(`\\[data-remark-note="${type}"\\]\\)\\s*\\{([^}]*)\\}`))[1];
    const want = block.match(/--rn-bg-mix:\s*([\d.]+%)/)?.[1] ?? defaultMix;
    assert.equal(tokens[`--site-${type}-tint-mix`], want, `${type} tint mix`);
  }
});

test('site css: the accent-low and inline-code surfaces are painted with the gated mix tokens', () => {
  const siteCss = read('../src/styles/site.css');
  assert.match(
    siteCss,
    /--sl-color-accent-low:\s*color-mix\(in oklab,\s*var\(--site-accent\)\s*var\(--site-accent-low-mix\),\s*var\(--site-page\)\)/,
  );
  assert.match(
    siteCss,
    /--sl-color-bg-inline-code:\s*color-mix\(in oklab,\s*var\(--site-text\)\s*var\(--site-code-mix\),\s*var\(--site-page\)\)/,
  );
});
