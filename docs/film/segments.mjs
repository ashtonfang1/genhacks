import {
  launch,
  recordApp,
  encodeApp,
  renderStage,
  openApp,
  clickAt,
  clickText,
  scrollToSel,
  SLOW,
} from './lib.mjs';
import { SCENES } from './plan.mjs';

/** Beats are written in film seconds; clock() converts them to capture time. */
function clock(page) {
  const t0 = Date.now();
  return async (seconds) => {
    const left = t0 + seconds * SLOW * 1000 - Date.now();
    if (left > 0) await page.waitForTimeout(left);
  };
}

const RUN = {
  plan: async ({ page }) => {
    const at = clock(page);
    await at(0.15);
    await page.evaluate((d) => window.__fx.bar('04', 'The plan', d), 29200);
    await page.evaluate(() => window.__fx.zoom(1.055, 46, 10, 29200));
    await at(0.7);
    await page.evaluate(() => window.__fx.lt('A real day', 'Toronto · 23 June 2025 · 36 °C at the peak', 3800));
    await at(2.4);
    await page.evaluate(() => window.__fx.hl('.hero-clock', '3 h 20 on the clock', 3400));
    await at(6.2);
    await page.evaluate(() => window.__fx.hl('.shift-card', '4 h 40 in shade · 6 breaks · 2.5 L', 4400));
    await at(8.8);
    await scrollToSel(page, '.plan-card', 100, 1300);
    await at(10.4);
    await page.evaluate(() => window.__fx.lt('The maths', '3 h 20 work · 4 h 40 shade · 6 breaks', 4800));
    await at(11.2);
    await page.evaluate(() => window.__fx.hl('.timeline', 'Every break on one bar', 4400));
    await at(16.2);
    await scrollToSel(page, '.break-list', 230, 1100);
    await at(17.8);
    await page.evaluate(() => window.__fx.hl('.break-row', 'First break · 10:35 · 25 min · 250 ml', 5000));
    await at(22.4);
    await scrollToSel(page, '#hourly-title', 130, 1000);
    await at(24.0);
    await page.evaluate(() => window.__fx.lt('Not a guess', 'The published exposure limit, solved hour by hour', 4200));
    await at(28.6);
  },
  conditions: async ({ page }) => {
    const at = clock(page);
    await at(0.15);
    await page.evaluate((d) => window.__fx.bar('05', 'Conditions', d), 21500);
    await page.evaluate(() => window.__fx.zoom(1.045, 50, 10, 21500));
    await at(0.4);
    await clickText(page, 'Conditions', { ms: 650 });
    await at(1.9);
    await page.evaluate(() => window.__fx.lt('Conditions', 'The whole day on one curve', 3600));
    await at(2.7);
    await page.evaluate(() => window.__fx.hl('.stat-strip', '30.3 °C peak WBGT · 28.0 °C limit', 3400));
    await at(6.8);
    await page.evaluate(() => window.__fx.lt('A better question', 'When should we start?', 2600));
    await at(9.3);
    await scrollToSel(page, '.window-list', 170, 1200);
    await at(11.4);
    await page.evaluate(() => window.__fx.hl('.window', 'Best start · 5 h 10 on the clock · +1 h 50', 4800));
    await at(14.6);
    await page.evaluate(() => window.__fx.lt('Same shift, cooler hours', 'Start at 06:00 instead of 08:00 · +1 h 50 min', 4200));
    await at(20.9);
  },
  job: async ({ page }) => {
    const at = clock(page);
    await at(0.15);
    await page.evaluate((d) => window.__fx.bar('06', 'The job', d), 21600);
    await page.evaluate(() => window.__fx.zoom(1.045, 40, 10, 21600));
    await at(0.4);
    await clickText(page, 'Job', { ms: 650 });
    await at(1.9);
    await page.evaluate(() => window.__fx.lt('Work order', 'Five inputs. One plan.', 3200));
    await at(3.1);
    await scrollToSel(page, '.crew-row', 430, 1000);
    await at(4.8);
    await page.evaluate(() => window.__fx.hl('.crew-row', 'Crew sizes the water', 3600));
    await at(6.4);
    await clickAt(page, '[aria-label="One person more"]', { ms: 500, settle: 380 });
    await at(7.3);
    await clickAt(page, '[aria-label="One person more"]', { ms: 450, settle: 380 });
    await at(8.2);
    await clickAt(page, '[aria-label="One person more"]', { ms: 450, settle: 420 });
    await at(9.8);
    await scrollToSel(page, '.summary-rows', 200, 900);
    await at(10.4);
    await page.evaluate(() => window.__fx.hl('.summary-rows', '10.0 L water · 1 × 18 L jug', 4200));
    await at(13.6);
    await scrollToSel(page, '.toggle', 500, 900);
    await at(15.0);
    await clickAt(page, '.toggle', { ms: 500, settle: 520 });
    await at(16.5);
    await scrollToSel(page, '.summary-rows', 200, 800);
    await at(17.1);
    await page.evaluate(() => window.__fx.hl('.summary-rows', 'Lower limit · stricter plan', 3600));
    await at(21.0);
  },
  ask: async ({ page }) => {
    const at = clock(page);
    await at(0.15);
    await page.evaluate((d) => window.__fx.bar('07', 'Ask Shade', d), 18900);
    await at(0.4);
    await clickText(page, 'Ask Shade', { ms: 650, settle: 600 });
    await at(2.4);
    await page.evaluate(() => window.__fx.lt('Ask Shade', 'Plain words in · a real plan out', 3400));
    await at(4.8);
    await clickText(page, 'How many breaks?', { ms: 600, settle: 700 });
    await at(6.8);
    await page.evaluate(() => window.__fx.hl('.exchange', 'Six breaks · from the same engine', 3400));
    await at(9.4);
    await clickText(page, 'I am not acclimatised', { ms: 600, settle: 700 });
    await at(11.6);
    await page.evaluate(() => window.__fx.hl('.exchange:last-child', 'The plan changed', 3000));
    await at(14.2);
    await page.evaluate(() => window.__fx.lt('No account · No API key', 'Every answer is calculated, not generated', 3600));
    await at(18.4);
  },
  guide: async ({ page }) => {
    const at = clock(page);
    await at(0.15);
    await page.evaluate((d) => window.__fx.bar('08', 'The guide', d), 8800);
    await page.evaluate(() => window.__fx.zoom(1.04, 50, 10, 8800));
    await at(0.35);
    await clickText(page, 'Guide', { ms: 600 });
    await at(2.0);
    await scrollToSel(page, '#emergency-title', 140, 800);
    await at(3.2);
    await page.evaluate(() => window.__fx.hl('.first-ten', 'The first ten minutes · call · cool · don’t wait', 4200));
    await at(8.4);
  },
};

const names = process.argv.slice(2);
const list = SCENES.filter((s) => names.length === 0 || names.includes(s.name));
const browser = await launch();
for (const s of list) {
  if (s.kind === 'stage') {
    await renderStage(browser, { name: s.name, scene: s.scene, dur: s.dur });
  } else {
    await recordApp(browser, {
      name: s.name,
      dur: s.dur,
      open: (b) => openApp(b, { hash: s.hash }),
      run: RUN[s.name],
    });
    encodeApp(s.name, s.dur);
  }
}
await browser.close();
console.log('done', list.map((s) => s.name).join(' '));
