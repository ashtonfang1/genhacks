import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';

export const FF = '/tmp/ffmpeg/node_modules/ffmpeg-static/ffmpeg';
export const FP = '/tmp/ffmpeg/node_modules/ffprobe-static/bin/linux/x64/ffprobe';
export const ROOT = '/tmp/film';
export const APP = 'http://localhost:3000';

export async function launch() {
  return chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      '--force-color-profile=srgb',
      '--disable-lcd-text',
      '--font-render-hinting=none',
    ],
  });
}

/** Film furniture drawn over the real app: bottom bar, lower third, highlight, cursor. */
function overlay() {
  const css = `
  #fx{position:fixed;inset:0;z-index:2147483000;pointer-events:none;
      font-family:'IBM Plex Mono',ui-monospace,monospace;color:#17150f}
  #fx .bar{position:absolute;left:0;right:0;bottom:0;height:46px;background:#17150f;color:#f2ede2;
      display:flex;align-items:center;justify-content:space-between;padding:0 40px;
      font-size:12px;letter-spacing:.16em;text-transform:uppercase}
  #fx .bar b{color:#f3c33b;font-weight:500}
  #fx .bar .dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#e0491c;margin-right:9px;
      vertical-align:middle;animation:fxblink 1.4s ease-in-out infinite}
  @keyframes fxblink{50%{opacity:.25}}
  #fx .lt{position:absolute;left:64px;bottom:88px;max-width:980px;background:#17150f;color:#f2ede2;
      padding:15px 24px 17px;border-left:6px solid #e0491c;opacity:0;transform:translateY(26px) scale(.985);
      transition:opacity .55s ease,transform .85s cubic-bezier(.22,.8,.2,1)}
  #fx .lt.on{opacity:1;transform:none}
  #fx .lt .k{display:block;font-size:10.5px;letter-spacing:.26em;color:#f3c33b;text-transform:uppercase;margin-bottom:7px}
  #fx .lt .t{display:block;font-family:'IBM Plex Sans',system-ui,sans-serif;font-size:28px;font-weight:600;
      letter-spacing:-.01em;line-height:1.18}
  #fx .hl{position:absolute;border:2px solid #e0491c;border-radius:7px;opacity:0;
      box-shadow:0 0 0 9999px rgba(23,21,15,.16);transition:opacity .35s ease}
  #fx .hl.on{opacity:1}
  #fx .tag{position:absolute;right:64px;bottom:88px;background:#e0491c;color:#fff;font-size:12px;
      letter-spacing:.14em;text-transform:uppercase;padding:9px 14px;white-space:nowrap;border-radius:3px;
      opacity:0;transform:translateY(12px);transition:opacity .45s ease,transform .7s cubic-bezier(.22,.8,.2,1);
      box-shadow:0 8px 20px rgba(23,21,15,.28)}
  #fx .tag.on{opacity:1;transform:none}
  #fx .lead{position:absolute;inset:0;opacity:0;transition:opacity .45s ease}
  #fx .lead.on{opacity:1}
  #fx .lead line{stroke:#e0491c;stroke-width:2}
  #fx .cur{position:absolute;left:0;top:0;width:28px;height:28px;will-change:transform}
  #fx .cur svg{filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}
  #fx .ring{position:absolute;width:52px;height:52px;margin:-26px 0 0 -26px;border:2px solid #e0491c;
      border-radius:50%;opacity:0}
  #fx .ring.go{animation:fxring .55s ease-out}
  @keyframes fxring{from{opacity:.95;transform:scale(.25)}to{opacity:0;transform:scale(1.5)}}
  #fx .vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 44%,transparent 58%,rgba(23,21,15,.2) 100%)}
  #fx .grain{position:absolute;inset:-40px;opacity:.12;mix-blend-mode:multiply;
      background-image:radial-gradient(rgba(23,21,15,.6) .6px,transparent .7px);background-size:3px 3px}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const fx = document.createElement('div');
  fx.id = 'fx';
  fx.innerHTML = `
    <div class="vig"></div>
    <div class="grain"></div>
    <div class="lt"><span class="k"></span><span class="t"></span></div>
    <div class="cur"><svg viewBox="0 0 24 24" width="28" height="28">
      <path d="M4 2.5 19.5 12 12 13.4 8.6 20.6z" fill="#fffdf7" stroke="#17150f" stroke-width="1.6"
        stroke-linejoin="round"/></svg></div>
    <div class="bar"><span><span class="dot"></span><b class="num">00</b> / <span class="name">The film</span></span>
      <span class="right">Toronto · 23 Jun 2025 · 36 °C peak air</span></div>`;
  document.body.appendChild(fx);

  const cur = fx.querySelector('.cur');
  const lt = fx.querySelector('.lt');
  const hlBox = document.createElement('div');
  hlBox.className = 'hl';
  fx.appendChild(hlBox);

  const lead = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lead.setAttribute('class', 'lead');
  lead.setAttribute('viewBox', '0 0 1600 900');
  const leadLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  lead.appendChild(leadLine);
  fx.appendChild(lead);

  const tag = document.createElement('div');
  tag.className = 'tag';
  fx.appendChild(tag);

  let hlTimer = null;
  let hlStop = null;
  let ltTimer = null;

  window.addEventListener(
    'pointermove',
    (event) => {
      cur.style.transform = `translate(${event.clientX - 4}px, ${event.clientY - 3}px)`;
    },
    true,
  );

  window.addEventListener(
    'pointerdown',
    (event) => {
      const ring = document.createElement('div');
      ring.className = 'ring';
      ring.style.left = `${event.clientX}px`;
      ring.style.top = `${event.clientY}px`;
      fx.appendChild(ring);
      requestAnimationFrame(() => ring.classList.add('go'));
      setTimeout(() => ring.remove(), 700);
    },
    true,
  );

  window.__fx = {
    bar(num, name) {
      fx.querySelector('.num').textContent = num;
      fx.querySelector('.name').textContent = name;
    },
    lt(kicker, text, hold = 4000) {
      clearTimeout(ltTimer);
      lt.querySelector('.k').textContent = kicker;
      lt.querySelector('.t').textContent = text;
      lt.classList.add('on');
      ltTimer = setTimeout(() => lt.classList.remove('on'), hold);
    },
    hl(selector, text, hold = 4000) {
      const el = document.querySelector(selector);
      if (!el) return;
      clearInterval(hlTimer);
      clearTimeout(hlStop);
      tag.textContent = text;
      const place = () => {
        let r = el.getBoundingClientRect();
        try {
          const range = document.createRange();
          range.selectNodeContents(el);
          const tight = range.getBoundingClientRect();
          if (tight.width > 4 && tight.height > 4) r = tight;
        } catch {
          /* keep the element box */
        }
        hlBox.style.left = `${r.left - 7}px`;
        hlBox.style.top = `${r.top - 7}px`;
        hlBox.style.width = `${r.width + 14}px`;
        hlBox.style.height = `${r.height + 14}px`;
        const t = tag.getBoundingClientRect();
        leadLine.setAttribute('x1', r.left + r.width + 7);
        leadLine.setAttribute('y1', r.top + r.height + 7);
        leadLine.setAttribute('x2', t.left);
        leadLine.setAttribute('y2', t.top + t.height / 2);
      };
      place();
      hlTimer = setInterval(place, 120);
      requestAnimationFrame(() => {
        hlBox.classList.add('on');
        tag.classList.add('on');
        lead.classList.add('on');
      });
      hlStop = setTimeout(() => {
        hlBox.classList.remove('on');
        tag.classList.remove('on');
        lead.classList.remove('on');
        clearInterval(hlTimer);
      }, hold);
    },
    zoom(scale, ox = 50, oy = 40, ms = 20000) {
      const root = document.getElementById('root');
      root.style.transformOrigin = `${ox}% ${oy}%`;
      root.style.transition = `transform ${ms}ms cubic-bezier(.4,0,.2,1)`;
      root.style.transform = `scale(${scale})`;
    },
    reset() {
      const root = document.getElementById('root');
      root.style.transition = 'none';
      root.style.transform = 'none';
    },
  };
}

export async function openApp(browser, { hash = '/plan', width = 1600, height = 900 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(`${APP}/#${hash}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  await page.evaluate(overlay);
  await page.mouse.move(1180, 720);
  await page.waitForTimeout(200);
  return { context, page };
}

export async function openStage(browser, { card, dur }) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(`${APP}/video-stage.html?card=${card}&dur=${dur}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  return { context, page };
}

export async function record(browser, { name, dur, open, run }) {
  const dir = path.join(ROOT, 'cap', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const { context, page } = await open(browser);
  const cdp = await context.newCDPSession(page);
  let n = 0;
  const meta = [];
  cdp.on('Page.screencastFrame', (frame) => {
    const file = `${String(n).padStart(5, '0')}.jpg`;
    fs.writeFileSync(path.join(dir, file), Buffer.from(frame.data, 'base64'));
    meta.push({ file, ts: frame.metadata.timestamp });
    n += 1;
    cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 95,
    maxWidth: 1600,
    maxHeight: 900,
    everyNthFrame: 1,
  });
  const t0 = Date.now();
  try {
    if (run) await run({ page, dur });
  } catch (error) {
    console.error(`[${name}] script error:`, error.message);
  }
  const left = dur - (Date.now() - t0) / 1000;
  if (left > 0) await page.waitForTimeout(left * 1000);
  await cdp.send('Page.stopScreencast');
  await page.waitForTimeout(300);
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ duration: dur, frames: meta }));
  await context.close();
  const fps = n / dur;
  console.log(`[${name}] ${n} frames · ${fps.toFixed(1)} fps · ${dur}s`);
  return { frames: n, fps };
}

export function encode(name, planned = 0) {
  const dir = path.join(ROOT, 'cap', name);
  const raw = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
  const meta = Array.isArray(raw) ? raw : raw.frames;
  if (meta.length < 2) throw new Error(`no frames for ${name}`);
  const span = meta[meta.length - 1].ts - meta[0].ts + 1 / 30;
  // A still hold at the end of a scene sends no frames. Pad to the planned
  // length so the voiceover never runs past the picture.
  const total = Math.max(planned, raw.duration ?? 0, span);
  const lines = [];
  let acc = 0;
  for (let i = 0; i < meta.length; i += 1) {
    const rest = total - acc;
    const d = i + 1 < meta.length ? Math.max(0.008, meta[i + 1].ts - meta[i].ts) : Math.max(0.008, rest);
    lines.push(`file '${meta[i].file}'`, `duration ${d.toFixed(4)}`);
    acc += d;
  }
  lines.push(`file '${meta[meta.length - 1].file}'`);
  fs.writeFileSync(path.join(dir, 'list.txt'), lines.join('\n'));
  const out = path.join(ROOT, 'seg', `${name}.mp4`);
  execFileSync(
    FF,
    [
      '-y',
      '-f', 'concat',
      '-safe', '0',
      '-i', path.join(dir, 'list.txt'),
      '-vf', 'fps=30,scale=1600:900:flags=lanczos,format=yuv420p',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '17',
      '-movflags', '+faststart',
      out,
    ],
    { stdio: 'pipe' },
  );
  const probe = execFileSync(FP, [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out,
  ]).toString().trim();
  console.log(`[${name}] encoded ${out} · ${probe}s`);
  return { out, duration: Number(probe) };
}

export async function moveTo(page, x, y, ms = 700) {
  const start = await page.evaluate(() => {
    const c = document.querySelector('#fx .cur');
    const m = new DOMMatrixReadOnly(getComputedStyle(c).transform);
    return { x: m.m41 + 4, y: m.m42 + 3 };
  });
  const steps = Math.max(10, Math.round(ms / 16));
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    await page.mouse.move(start.x + (x - start.x) * e, start.y + (y - start.y) * e);
    await page.waitForTimeout(ms / steps);
  }
}

export async function clickAt(page, selector, { ms = 700, settle = 260 } = {}) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  await moveTo(page, box.x + box.width / 2, box.y + box.height / 2, ms);
  await page.mouse.down();
  await page.waitForTimeout(70);
  await page.mouse.up();
  await page.waitForTimeout(settle);
}

export async function clickText(page, text, { ms = 700, settle = 260 } = {}) {
  const box = await page.getByText(text, { exact: false }).first().boundingBox();
  if (!box) throw new Error(`no box for text ${text}`);
  await moveTo(page, box.x + box.width / 2, box.y + box.height / 2, ms);
  await page.mouse.down();
  await page.waitForTimeout(70);
  await page.mouse.up();
  await page.waitForTimeout(settle);
}

export async function glide(page, top, ms = 1200) {
  await page.evaluate(
    ([y, d]) => {
      const start = window.scrollY;
      const t0 = performance.now();
      const step = () => {
        const p = Math.min(1, (performance.now() - t0) / d);
        const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
        window.scrollTo(0, start + (y - start) * e);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    [top, ms],
  );
  await page.waitForTimeout(ms + 60);
}

export async function scrollToSel(page, selector, offset = 120, ms = 1200) {
  const top = await page.evaluate(
    ([sel, off]) => {
      const el = document.querySelector(sel);
      if (!el) return window.scrollY;
      return window.scrollY + el.getBoundingClientRect().top - off;
    },
    [selector, offset],
  );
  await glide(page, Math.max(0, top), ms);
}
