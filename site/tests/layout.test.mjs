// Measures the built docs in a real browser: heading spacing, lead paragraph, line length,
// text wrapping and narrow-screen overflow. The checks read computed styles, so a rule that
// is written but never reaches the element (a margin on an element Starlight wraps) fails here.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { base, launch, openPage, startPreview } from '../scripts/browser-run.mjs';

let server;
let browser;
before(async () => {
  server = await startPreview();
  browser = await launch('chromium');
});
after(async () => {
  await browser?.close();
  server?.stop();
});

const open = (path, viewport) => openPage(browser, `${server.origin}${base}${path}`, { scheme: 'light', viewport });
const px = (value) => Number.parseFloat(value);

test('layout: a heading sits closer to its own text than to the text above it', async () => {
  const { page, context } = await open('/start/introduction/', { width: 1280, height: 900 });
  const gaps = await page.evaluate(() => {
    const wrapper = document.querySelector('.doc-body .sl-heading-wrapper.level-h2');
    const before = wrapper.previousElementSibling.getBoundingClientRect();
    const after = wrapper.nextElementSibling.getBoundingClientRect();
    const box = wrapper.getBoundingClientRect();
    return { above: box.top - before.bottom, below: after.top - box.bottom };
  });
  assert.ok(gaps.above >= 40, `space above an h2 is ${gaps.above}px, want at least 40`);
  assert.ok(gaps.below >= 8 && gaps.below <= 20, `space below an h2 is ${gaps.below}px, want 8 to 20`);
  assert.ok(gaps.above > gaps.below * 2, 'space above is more than twice the space below');
  await context.close();
});

test('layout: lists and blocks have breathing room and the first paragraph is the lead', async () => {
  const { page, context } = await open('/start/introduction/', { width: 1280, height: 900 });
  const facts = await page.evaluate(() => {
    const body = document.querySelector('.doc-body');
    const lead = body.querySelector(':scope > p');
    const list = body.querySelector(':scope > ul');
    const para = body.querySelectorAll(':scope > p')[1];
    return {
      leadSize: getComputedStyle(lead).fontSize,
      paraSize: getComputedStyle(para).fontSize,
      leadColor: getComputedStyle(lead).color,
      paraColor: getComputedStyle(para).color,
      listBottom: getComputedStyle(list).marginBottom,
      paraWidth: para.getBoundingClientRect().width,
      seventyCh: (() => {
        const probe = document.createElement('div');
        probe.style.cssText = 'width:70ch;position:absolute;visibility:hidden';
        para.append(probe);
        const width = probe.getBoundingClientRect().width;
        probe.remove();
        return width;
      })(),
      paraWrap: getComputedStyle(para).textWrap,
      h1Wrap: getComputedStyle(document.querySelector('.doc-title')).textWrap,
      lineHeight: getComputedStyle(para).lineHeight,
    };
  });
  assert.equal(facts.leadSize, '18px');
  assert.equal(facts.paraSize, '16px');
  assert.notEqual(facts.leadColor, facts.paraColor, 'the lead is muted against body text');
  assert.ok(px(facts.listBottom) >= 12, `list margin-bottom ${facts.listBottom}`);
  assert.ok(facts.paraWidth <= facts.seventyCh, `paragraph is ${facts.paraWidth}px wide, over 70 characters (${facts.seventyCh}px)`);
  assert.match(facts.paraWrap, /pretty|balance/);
  assert.match(facts.h1Wrap, /balance/);
  assert.ok(px(facts.lineHeight) / 16 >= 1.55, `line height ${facts.lineHeight}`);
  await context.close();
});

test('layout: at 390px wide no page scrolls sideways', async () => {
  for (const path of ['/', '/start/introduction/', '/start/get-started/', '/looks/band/', '/reference/tokens/']) {
    const { page, context } = await open(path, { width: 390, height: 844 });
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, `${path}: page is ${width}px wide at 390px`);
    await context.close();
  }
});

test('layout: at 390px the page title is on the first screen and the menu is folded', async () => {
  const { page, context } = await open('/start/introduction/', { width: 390, height: 844 });
  const facts = await page.evaluate(() => ({
    titleTop: document.querySelector('.doc-title').getBoundingClientRect().top,
    open: document.querySelector('.side-menu').open,
  }));
  assert.equal(facts.open, false, 'the menu starts folded on a narrow screen');
  assert.ok(facts.titleTop < 700, `the title starts ${facts.titleTop}px down, below the first screen`);
  await page.click('.side-menu > summary');
  assert.equal(await page.evaluate(() => document.querySelector('.side-menu').open), true, 'the menu opens on press');
  await context.close();
});

test('layout: the home page keeps its full width and the hero lead sits clear of the heading', async () => {
  const { page, context } = await open('/', { width: 1280, height: 900 });
  const facts = await page.evaluate(() => {
    const h1 = document.querySelector('.hero h1');
    const lede = h1.nextElementSibling;
    return {
      gap: lede.getBoundingClientRect().top - h1.getBoundingClientRect().bottom,
      wrap: document.querySelector('.hero .wrap').getBoundingClientRect().width,
      lookColumns: getComputedStyle(document.querySelector('.lookgrid')).gridTemplateColumns.split(' ').length,
      noteMargin: getComputedStyle(document.querySelector('.sec aside[data-remark-note]')).marginTop,
    };
  });
  assert.ok(facts.gap >= 24, `the lead is only ${facts.gap}px below the heading, so the underline runs through it`);
  assert.ok(facts.wrap >= 1100, `the home column is ${facts.wrap}px wide, not the full 1180px`);
  assert.equal(facts.lookColumns, 3, 'the looks grid has three columns at 1280px');
  assert.equal(facts.noteMargin, '0px', 'docs prose margins must not reach the notes on the home page');
  await context.close();
});

test('layout: a notes page keeps one reading column and a styled code box', async () => {
  const { page, context } = await open('/notes/tip/', { width: 1280, height: 900 });
  const facts = await page.evaluate(() => {
    const box = document.querySelector('.copycode');
    return {
      doc: document.querySelector('.doc').getBoundingClientRect().width,
      boxBackground: getComputedStyle(box).backgroundColor,
      boxRadius: getComputedStyle(box).borderTopLeftRadius,
    };
  });
  assert.ok(facts.doc <= 46 * 16 + 1, `the reading column is ${facts.doc}px, wider than 46rem`);
  assert.notEqual(facts.boxBackground, 'rgba(0, 0, 0, 0)', 'the code box has a background');
  assert.notEqual(facts.boxRadius, '0px', 'the code box has rounded corners');
  await context.close();
});

test('layout: note text fills the width of its note', async () => {
  for (const path of ['/start/introduction/', '/looks/terminal/']) {
    const { page, context } = await open(path, { width: 1440, height: 900 });
    const capped = await page.evaluate(() =>
      [...document.querySelectorAll('[data-remark-note] [data-remark-part="content"] :is(p, ul, ol, dl)')]
        .map((element) => getComputedStyle(element).maxWidth)
        .filter((value) => value !== 'none'));
    assert.deepEqual(capped, [], `${path}: note text has a maximum width`);
    await context.close();
  }
});

test('layout: at 375px a preview note stays inside its card', async () => {
  const { page, context } = await open('/frameworks/astro/', { width: 375, height: 800 });
  const spill = await page.locator('.preview').first().evaluate((card) => {
    const edge = card.getBoundingClientRect().right;
    return Math.max(...[...card.querySelectorAll('aside')].map((note) => note.getBoundingClientRect().right - edge));
  });
  assert.ok(spill <= 0, `a preview note extends ${spill}px past its card`);
  await context.close();
});
