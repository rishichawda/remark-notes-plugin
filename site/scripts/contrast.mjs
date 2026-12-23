// WCAG 2.x contrast for the site's color tokens. Logic only: the pairs live in
// src/data/contrast-pairs.json and the tokens in src/styles/tokens.css.

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function parseHex(hex) {
  if (typeof hex !== 'string' || !HEX.test(hex)) throw new Error(`Not a hex color: ${hex}`);
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

function luminance(hex) {
  const [r, g, b] = parseHex(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colors, 1 to 21. */
export function ratio(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

const toHex = (channels) =>
  '#' + channels.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('');

/** `fg` painted at `alpha` (0 to 1) over opaque `bg`, in sRGB (how a browser composites a translucent fill). */
export function composite(fg, bg, alpha) {
  const f = parseHex(fg);
  const b = parseHex(bg);
  return toHex(f.map((c, i) => c * alpha + b[i] * (1 - alpha)));
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055);

function toOklab(hex) {
  const [r, g, b] = parseHex(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return toHex(
    [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map(fromLinear),
  );
}

/** CSS `color-mix(in oklab, color amount, over)` for two opaque colors; `amount` is 0 to 1. */
export function mixOklab(color, amount, over) {
  const c = toOklab(color);
  const o = toOklab(over);
  return fromOklab(c.map((v, i) => v * amount + o[i] * (1 - amount)));
}

// Reads flat `selector { --name: value; }` rules. Only the light block (:root) and the
// dark block ([data-theme='dark']) are used; keep token rules out of @media and nesting.
function readBlocks(css) {
  const blocks = { light: {}, dark: {} };
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, selector, body] of stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = selector.split(',').map((s) => s.trim().replace(/"/g, "'"));
    const target = selectors.includes(':root') ? 'light' : selectors.includes("[data-theme='dark']") ? 'dark' : null;
    if (!target) continue;
    for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+?)\s*(?:;|$)/g)) {
      blocks[target][name] = value;
    }
  }
  return blocks;
}

/** Every custom property as the given scheme sees it, var() chains followed, in raw form. */
export function resolveTokens(css, scheme) {
  const { light, dark } = readBlocks(css);
  const raw = scheme === 'dark' ? { ...light, ...dark } : light;
  const out = {};
  const resolve = (name, seen = []) => {
    if (seen.includes(name)) throw new Error(`Circular token ${[...seen, name].join(' -> ')}`);
    if (!(name in raw)) throw new Error(`Unresolved token ${name} (${scheme})`);
    const ref = raw[name].match(/^var\(\s*(--[\w-]+)\s*\)$/);
    return ref ? resolve(ref[1], [...seen, name]) : raw[name];
  };
  for (const name of Object.keys(raw)) out[name] = resolve(name);
  return out;
}

/**
 * Returns the pairs whose contrast is under `min` (default 4.5). Throws when a token is
 * missing or is not a plain hex, so a pair can never go unchecked.
 *
 * `bg` is a token name, or a mixed surface whose percentage is read from the css:
 *   { kind: 'tint', color, over, amount }  `color` at `amount` alpha composited over `over`
 *                                           (the package's color-mix(... N%, transparent) fill)
 *   { kind: 'mix',  color, over, amount }  color-mix(in oklab, color amount, over)
 */
export function checkPairs(css, pairs) {
  // An empty block means a selector changed: fail, so one scheme is never checked on the other's colors.
  const blocks = readBlocks(css);
  for (const { scheme } of pairs) {
    if (blocks[scheme] && !Object.keys(blocks[scheme]).length) throw new Error(`contrast: no ${scheme} tokens found`);
  }
  const maps = { light: resolveTokens(css, 'light'), dark: resolveTokens(css, 'dark') };
  const failures = [];
  for (const pair of pairs) {
    const map = maps[pair.scheme];
    if (!map) throw new Error(`Unknown scheme ${pair.scheme}`);
    const hexOf = (name) => {
      if (!(name in map)) throw new Error(`Unresolved token ${name} (${pair.scheme})`);
      if (!HEX.test(map[name])) throw new Error(`Token ${name} is not a hex color: ${map[name]}`);
      return map[name];
    };
    const surfaceOf = (bg) => {
      if (typeof bg === 'string') return hexOf(bg);
      if (!bg || (bg.kind !== 'tint' && bg.kind !== 'mix')) {
        throw new Error(`Unknown surface kind ${bg?.kind} (${pair.scheme})`);
      }
      const amount = map[bg.amount];
      if (amount === undefined) throw new Error(`Unresolved token ${bg.amount} (${pair.scheme})`);
      const percent = amount.match(/^(\d+(?:\.\d+)?)%$/);
      if (!percent) throw new Error(`Token ${bg.amount} is not a percentage: ${amount}`);
      const color = hexOf(bg.color);
      const over = hexOf(bg.over);
      const fraction = Number(percent[1]) / 100;
      return bg.kind === 'tint' ? composite(color, over, fraction) : mixOklab(color, fraction, over);
    };
    const value = ratio(hexOf(pair.fg), surfaceOf(pair.bg));
    if (value < (pair.min ?? 4.5)) failures.push({ pair, ratio: value });
  }
  return failures;
}
