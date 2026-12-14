import { launch, record, encode, openApp, openStage, clickAt, clickText, moveTo, scrollToSel } from './lib.mjs';

const wait = (page, ms) => page.waitForTimeout(ms);

/** Absolute beats: a slow action can never push the rest of the scene late. */
function clock(page) {
  const t0 = Date.now();
  return async (seconds) => {
    const left = t0 + seconds * 1000 - Date.now();
    if (left > 0) await page.waitForTimeout(left);
  };
}

const SEGMENTS = {
  title: {
    dur: 24.8,
    open: (browser) => openStage(browser, { card: 'title', dur: 25 }),
    run: async ({ page }) => {
      await page.evaluate(() => window.__go());
    },
  },
  problem: {
    dur: 15.9,
    open: (browser) => openStage(browser, { card: 'problem', dur: 16 }),
    run: async ({ page }) => {
      await page.evaluate(() => window.__go());
    },
  },
  plan: {
    dur: 34.5,
    open: (browser) => openApp(browser, { hash: '/plan' }),
    run: async ({ page }) => {
      const at = clock(page);
      await at(0.2);
      await page.evaluate(() => {
        window.__fx.bar('03', 'The plan');
        window.__fx.zoom(1.055, 34, 8, 33000);
      });
      await at(1.0);
      await page.evaluate(() => window.__fx.lt('Shift docket', '08:00–16:00 · moderate work · in sun', 5200));
      await at(2.0);
      await page.evaluate(() => window.__fx.hl('.hero-clock', '3 h 20 on the clock', 5500));
      await at(8.0);
      await page.evaluate(() => window.__fx.hl('.shift-card', '4 h 40 in shade · 6 breaks · 2.5 L', 5500));
      await at(14.0);
      await scrollToSel(page, '.plan-card', 90, 1400);
      await at(16.0);
      await page.evaluate(() =>
        window.__fx.lt('The plan', '3 h 20 work · 4 h 40 shade · 6 breaks · 2.5 L', 6000),
      );
      await at(17.0);
      await page.evaluate(() => window.__fx.hl('.timeline', 'Every break on one bar', 5200));
      await at(22.5);
      await scrollToSel(page, '.break-list', 240, 1200);
      await at(24.0);
      await page.evaluate(() => window.__fx.hl('.break-row', 'First break 10:35 · 25 min', 5600));
      await at(29.6);
      await scrollToSel(page, '#hourly-title', 150, 1200);
      await at(31.6);
    },
  },
  conditions: {
    dur: 29.7,
    open: (browser) => openApp(browser, { hash: '/plan' }),
    run: async ({ page }) => {
      const at = clock(page);
      await at(0.2);
      await page.evaluate(() => {
        window.__fx.bar('04', 'Conditions');
        window.__fx.zoom(1.05, 50, 8, 28000);
      });
      await at(0.4);
      await clickText(page, 'Conditions', { ms: 900 });
      await at(2.2);
      await page.evaluate(() => window.__fx.lt('Conditions', 'Estimated WBGT · every hour', 5000));
      await at(3.2);
      await page.evaluate(() => window.__fx.hl('.stat-strip', '30.3 °C peak · 28.0 °C limit', 6000));
      await at(9.5);
      const box = await page.locator('svg[role="slider"]').first().boundingBox();
      const y = box.y + box.height * 0.5;
      await moveTo(page, box.x + box.width * 0.62, y, 700);
      await page.mouse.down();
      await moveTo(page, box.x + box.width * 0.45, y, 900);
      await page.mouse.up();
      await at(11.8);
      await page.mouse.down();
      await moveTo(page, box.x + box.width * 0.62, y, 900);
      await page.mouse.up();
      await at(14.5);
      await page.evaluate(() =>
        window.__fx.lt('The chart', 'Bars above the line are the hours that cost you', 5800),
      );
      await at(20.0);
      await scrollToSel(page, '.window-list', 170, 1300);
      await at(21.6);
      await page.evaluate(() => window.__fx.hl('.window', 'Best start · +1 h 50', 5600));
      await at(27.2);
      await page.evaluate(() => window.__fx.lt('Better start times', 'Same shift, different start', 2400));
      await at(28.6);
    },
  },
  job: {
    dur: 26.4,
    open: (browser) => openApp(browser, { hash: '/plan' }),
    run: async ({ page }) => {
      const at = clock(page);
      await at(0.2);
      await page.evaluate(() => {
        window.__fx.bar('05', 'The job');
        window.__fx.zoom(1.05, 40, 8, 25000);
      });
      await at(0.4);
      await clickText(page, 'Job', { ms: 900 });
      await at(2.2);
      await page.evaluate(() => window.__fx.lt('Work order', 'Workload · exposure · shift · crew', 5000));
      await at(3.0);
      await scrollToSel(page, '.crew-row', 380, 900);
      await at(4.2);
      await page.evaluate(() => window.__fx.hl('.crew-row', 'Crew sizes water and jugs', 4200));
      await at(4.8);
      await clickAt(page, '[aria-label="One person more"]', { ms: 600, settle: 400 });
      await at(6.0);
      await clickAt(page, '[aria-label="One person more"]', { ms: 400, settle: 400 });
      await at(7.2);
      await clickAt(page, '[aria-label="One person more"]', { ms: 400, settle: 400 });
      await at(8.6);
      await scrollToSel(page, '.summary-rows', 180, 1000);
      await at(9.8);
      await page.evaluate(() => window.__fx.hl('.summary-rows', '11.2 L for four people', 5200));
      await at(15.4);
      await scrollToSel(page, '.toggle', 500, 1000);
      await at(16.8);
      await clickAt(page, '.toggle', { ms: 700, settle: 500 });
      await at(18.6);
      await page.evaluate(() => window.__fx.lt('Not acclimatised', 'The limits tighten', 4800));
      await at(19.2);
      await scrollToSel(page, '.summary-rows', 180, 900);
      await at(20.2);
      await page.evaluate(() => window.__fx.hl('.summary-rows', 'Lower limit · stricter plan', 4800));
      await at(25.2);
    },
  },
  ask: {
    dur: 20.1,
    open: (browser) => openApp(browser, { hash: '/plan' }),
    run: async ({ page }) => {
      const at = clock(page);
      await at(0.2);
      await page.evaluate(() => window.__fx.bar('06', 'Ask Shade'));
      await at(0.4);
      await clickText(page, 'Ask Shade', { ms: 900, settle: 700 });
      await at(2.6);
      await page.evaluate(() => window.__fx.lt('Ask Shade', 'Not a chat wrapper', 4000));
      await at(3.4);
      await clickText(page, 'How many breaks?', { ms: 800, settle: 700 });
      await at(5.6);
      await page.evaluate(() => window.__fx.hl('.exchange', 'Six breaks · from the same engine', 4500));
      await at(10.4);
      await clickText(page, 'I am not acclimatised', { ms: 800, settle: 700 });
      await at(12.6);
      await page.evaluate(() => window.__fx.hl('.exchange:last-child', 'The plan changed', 4000));
      await at(16.8);
      await page.evaluate(() => window.__fx.lt('Ask Shade', 'Plain language in · a real shift out', 2200));
      await at(19.0);
    },
  },
  guide: {
    dur: 14.7,
    open: (browser) => openApp(browser, { hash: '/plan' }),
    run: async ({ page }) => {
      const at = clock(page);
      await at(0.2);
      await page.evaluate(() => {
        window.__fx.bar('07', 'The guide');
        window.__fx.zoom(1.04, 50, 8, 14000);
      });
      await at(0.4);
      await clickText(page, 'Guide', { ms: 900 });
      await at(2.0);
      await page.evaluate(() => window.__fx.lt('The guide', 'WBGT · limits · first aid', 4000));
      await at(2.8);
      await page.evaluate(() => window.__fx.hl('.guide-grid', 'Water · rest · acclimatisation', 5000));
      await at(8.2);
      await scrollToSel(page, '#emergency-title', 150, 1400);
      await at(9.8);
      await page.evaluate(() => window.__fx.hl('.first-ten', 'The first ten minutes', 4000));
      await at(14.0);
    },
  },
  print: {
    dur: 16.9,
    open: (browser) => openStage(browser, { card: 'print', dur: 17 }),
    run: async ({ page }) => {
      await page.evaluate(() => window.__go());
    },
  },
  end: {
    dur: 12.9,
    open: (browser) => openStage(browser, { card: 'end', dur: 13 }),
    run: async ({ page }) => {
      await page.evaluate(() => window.__go());
    },
  },
};

const names = process.argv.slice(2).filter((arg) => SEGMENTS[arg]);
const list = names.length ? names : Object.keys(SEGMENTS);
const browser = await launch();
const results = [];
for (const name of list) {
  const segment = SEGMENTS[name];
  const stats = await record(browser, {
    name,
    dur: segment.dur,
    open: segment.open,
    run: segment.run,
  });
  results.push({ name, ...stats });
}
await browser.close();
for (const name of list) {
  try {
    encode(name);
  } catch (error) {
    console.error(`[${name}] encode failed: ${error.message}`);
  }
}
console.log(JSON.stringify(results, null, 2));
