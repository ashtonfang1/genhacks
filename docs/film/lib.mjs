import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';

export const FF = '/tmp/ff/node_modules/ffmpeg-static/ffmpeg';
export const FP = '/tmp/ff/node_modules/ffprobe-static/bin/linux/x64/ffprobe';
export const ROOT = '/tmp/film2';
export const APP = 'http://localhost:3000';
export const SLOW = Number(process.env.FILM_SLOW || 2.25); // app scenes are captured slower, then played faster: true 60 fps motion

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

export const probe = (file) =>
  Number(execFileSync(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim());

/** New film furniture for the real app scenes. All times are in film milliseconds; the overlay runs at capture speed. */
function overlay(slow) {
  const css = `
  #fx{position:fixed;inset:0;z-index:2147483000;pointer-events:none;font-family:'Plex Mono',ui-monospace,monospace;color:#f6f0e4}
  #fx .fx-scrim{position:absolute;left:0;right:0;bottom:0;height:310px;background:linear-gradient(to top,rgba(10,8,6,.88),rgba(10,8,6,.52) 42%,transparent)}
  #fx .fx-lt{position:absolute;left:64px;bottom:120px;max-width:1240px;opacity:0;transform:translateY(38px);
      transition:opacity ${0.45 * slow}s ease,transform ${0.75 * slow}s cubic-bezier(.22,.8,.2,1)}
  #fx .fx-lt.on{opacity:1;transform:none}
  #fx .fx-lt .fx-k{display:block;font-size:19px;font-weight:500;letter-spacing:.26em;color:#f3c33b;text-transform:uppercase;margin-bottom:12px}
  #fx .fx-lt .fx-t{display:block;font-family:'Plex Sans',system-ui,sans-serif;font-size:45px;font-weight:600;letter-spacing:-.012em;
      line-height:1.18;text-shadow:0 2px 22px rgba(10,8,6,.6)}
  #fx .fx-bar{position:absolute;left:64px;right:64px;bottom:36px;display:flex;justify-content:space-between;align-items:center;
      font-size:17px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:rgba(246,240,228,.85)}
  #fx .fx-bar .fx-dot{display:inline-block;width:11px;height:11px;background:#e0491c;margin-right:14px}
  #fx .fx-bar b{color:#f3c33b;font-weight:500}
  #fx .fx-prog{position:absolute;left:0;right:0;bottom:0;height:6px;background:rgba(246,240,228,.14)}
  #fx .fx-prog i{display:block;height:100%;width:0;background:#e0491c}
  #fx .fx-hl{position:absolute;border:3px solid #e0491c;border-radius:14px;opacity:0;transform:scale(.985);
      box-shadow:0 0 0 9999px rgba(10,8,6,.34),0 0 0 7px rgba(224,73,28,.16);
      transition:opacity ${0.35 * slow}s ease,transform ${0.5 * slow}s cubic-bezier(.22,.8,.2,1)}
  #fx .fx-hl.on{opacity:1;transform:none}
  #fx .fx-tag{position:absolute;right:64px;bottom:114px;display:flex;align-items:center;gap:13px;background:#14120d;color:#f6f0e4;
      font-size:21px;font-weight:500;letter-spacing:.02em;padding:15px 26px;border-radius:999px;
      border:1.5px solid rgba(243,195,59,.6);opacity:0;transform:translateY(18px);
      transition:opacity ${0.35 * slow}s ease,transform ${0.55 * slow}s cubic-bezier(.22,.8,.2,1);
      box-shadow:0 16px 38px rgba(10,8,6,.5)}
  #fx .fx-tag i{width:11px;height:11px;border-radius:50%;background:#f3c33b;display:block;flex:none}
  #fx .fx-tag.on{opacity:1;transform:none}
  #fx .fx-lead{position:absolute;left:0;top:0;width:1920px;height:1080px;opacity:0;transition:opacity ${0.3 * slow}s ease}
  #fx .fx-lead.on{opacity:1}
  #fx .fx-lead line{stroke:#e0491c;stroke-width:2.5;stroke-opacity:.6;stroke-linecap:round}
  #fx .fx-cur{position:absolute;left:0;top:0;width:36px;height:36px;will-change:transform}
  #fx .fx-cur svg{filter:drop-shadow(0 3px 5px rgba(0,0,0,.45))}
  #fx .fx-ring{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;border:3px solid #e0491c;border-radius:50%;opacity:0}
  #fx .fx-ring.go{animation:fxring ${0.6 * slow}s ease-out}
  @keyframes fxring{from{opacity:.95;transform:scale(.22)}to{opacity:0;transform:scale(1.55)}}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const fx = document.createElement('div');
  fx.id = 'fx';
  fx.innerHTML = `
    <div class="fx-scrim"></div>
    <div class="fx-lt"><span class="fx-k"></span><span class="fx-t"></span></div>
    <div class="fx-bar"><span><span class="fx-dot"></span><b class="fx-num">00</b> / <span class="fx-name">The film</span></span>
      <span class="fx-right">Toronto · 23 Jun 2025 · 36 °C peak</span></div>
    <div class="fx-prog"><i></i></div>`;
  document.body.appendChild(fx);

  const lt = fx.querySelector('.fx-lt');
  const hlBox = document.createElement('div');
  hlBox.className = 'fx-hl';
  fx.appendChild(hlBox);

  const lead = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lead.setAttribute('class', 'fx-lead');
  lead.setAttribute('viewBox', '0 0 1920 1080');
  lead.setAttribute('width', '1920');
  lead.setAttribute('height', '1080');
  const leadLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  lead.appendChild(leadLine);
  fx.appendChild(lead);

  const tag = document.createElement('div');
  tag.className = 'fx-tag';
  tag.innerHTML = '<i></i><span></span>';
  fx.appendChild(tag);

  const cur = document.createElement('div');
  cur.className = 'fx-cur';
  cur.innerHTML =
    '<svg viewBox="0 0 24 24" width="36" height="36"><path d="M4 2.5 19.5 12 12 13.4 8.6 20.6z" fill="#fffdf7" stroke="#14120d" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  fx.appendChild(cur);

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
      ring.className = 'fx-ring';
      ring.style.left = `${event.clientX}px`;
      ring.style.top = `${event.clientY}px`;
      fx.appendChild(ring);
      requestAnimationFrame(() => ring.classList.add('go'));
      setTimeout(() => ring.remove(), 1400);
    },
    true,
  );

  window.__fx = {
    bar(num, name, durMs) {
      fx.querySelector('.fx-num').textContent = num;
      fx.querySelector('.fx-name').textContent = name;
      const fill = fx.querySelector('.fx-prog i');
      fill.style.transition = 'none';
      fill.style.width = '0%';
      requestAnimationFrame(() => {
        fill.style.transition = `width ${durMs * slow}ms linear`;
        fill.style.width = '100%';
      });
    },
    lt(kicker, text, hold = 4000) {
      clearTimeout(ltTimer);
      lt.querySelector('.fx-k').textContent = kicker;
      lt.querySelector('.fx-t').textContent = text;
      lt.classList.add('on');
      ltTimer = setTimeout(() => lt.classList.remove('on'), hold * slow);
    },
    hl(selector, text, hold = 4000) {
      const el = document.querySelector(selector);
      if (!el) return;
      clearInterval(hlTimer);
      clearTimeout(hlStop);
      tag.querySelector('span').textContent = text;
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
        hlBox.style.left = `${r.left - 9}px`;
        hlBox.style.top = `${r.top - 9}px`;
        hlBox.style.width = `${r.width + 18}px`;
        hlBox.style.height = `${r.height + 18}px`;
        const t = tag.getBoundingClientRect();
        leadLine.setAttribute('x1', r.left + r.width + 9);
        leadLine.setAttribute('y1', r.top + r.height + 9);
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
      }, hold * slow);
    },
    zoom(scale, ox = 50, oy = 40, ms = 20000) {
      // A transform on #root makes the app's fixed drawer and backdrop (Ask Shade) position
      // against the whole page instead of the viewport, so skip the push-in while one is open.
      if (document.querySelector('.drawer, .drawer-backdrop')) return;
      const root = document.getElementById('root');
      root.style.transformOrigin = `${ox}% ${oy}%`;
      root.style.transition = `transform ${ms * slow}ms cubic-bezier(.3,.08,.25,1)`;
      root.style.transform = `scale(${scale})`;
    },
  };
}

export async function openApp(browser, { hash = '/plan' } = {}) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(`${APP}/#${hash}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await page.evaluate(overlay, SLOW);
  await page.mouse.move(1380, 820);
  await page.waitForTimeout(250);
  return { context, page };
}

export async function openStage(browser, { scene }) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(`${APP}/video-stage.html?scene=${scene}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  return { context, page };
}

/** Record a real app scene with Chrome's screencast at half speed, as lossless PNG frames. */
export async function recordApp(browser, { name, dur, open, run }) {
  const dir = path.join(ROOT, 'cap', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const { context, page } = await open(browser);
  const cdp = await context.newCDPSession(page);
  let n = 0;
  const meta = [];
  cdp.on('Page.screencastFrame', (frame) => {
    const file = `${String(n).padStart(5, '0')}.png`;
    fs.writeFileSync(path.join(dir, file), Buffer.from(frame.data, 'base64'));
    meta.push({ file, ts: frame.metadata.timestamp });
    n += 1;
    cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'png', quality: 0, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const t0 = Date.now();
  try {
    if (run) await run({ page, dur });
  } catch (error) {
    console.error(`[${name}] script error:`, error.message);
  }
  const total = dur * SLOW;
  const left = total - (Date.now() - t0) / 1000;
  if (left > 0) await page.waitForTimeout(left * 1000);
  await cdp.send('Page.stopScreencast');
  await page.waitForTimeout(300);
  const base = meta.length ? meta[0].ts : 0;
  const frames = meta.map((m) => ({ file: m.file, ts: Number(((m.ts - base) / SLOW).toFixed(4)) }));
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ duration: dur, frames }));
  await context.close();
  console.log(`[${name}] captured ${n} frames · ${(n / total).toFixed(1)} cap-fps · ${(n / dur).toFixed(1)} film-fps`);
  return { frames: n };
}

/** Encode a recorded app scene to a 1920x1080 60 fps segment, with the real frame timing. */
export function encodeApp(name, planned) {
  const dir = path.join(ROOT, 'cap', name);
  const raw = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
  const meta = raw.frames;
  if (meta.length < 2) throw new Error(`no frames for ${name}`);
  const lines = [];
  let acc = 0;
  for (let i = 0; i < meta.length; i += 1) {
    const next = i + 1 < meta.length ? meta[i + 1].ts : Math.max(planned, meta[i].ts + 0.02);
    const d = Math.max(0.008, next - meta[i].ts);
    lines.push(`file '${meta[i].file}'`, `duration ${d.toFixed(4)}`);
    acc += d;
  }
  lines.push(`file '${meta[meta.length - 1].file}'`);
  fs.writeFileSync(path.join(dir, 'list.txt'), lines.join('\n'));
  const out = path.join(ROOT, 'seg', `${name}.mp4`);
  execFileSync(
    FF,
    [
      '-y', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'),
      '-vf', 'fps=60,scale=1920:1080:flags=lanczos,format=yuv420p',
      '-t', planned.toFixed(3),
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p',
      '-r', '60', '-movflags', '+faststart', out,
    ],
    { stdio: 'pipe' },
  );
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`[${name}] encoded ${out} · ${probe(out).toFixed(2)}s`);
  return out;
}

/** Render a designed stage scene frame by frame at exact 60 fps, straight into ffmpeg. */
export async function renderStage(browser, { name, scene, dur }) {
  const { context, page } = await openStage(browser, { scene });
  const cdp = await context.newCDPSession(page);
  const fps = 60;
  const totalFrames = Math.round(dur * fps);
  const out = path.join(ROOT, 'seg', `${name}.mp4`);
  const ff = spawn(
    FF,
    [
      '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
      '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14',
      '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', out,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] },
  );
  let ffErr = '';
  ff.stderr.on('data', (d) => {
    ffErr += d.toString();
  });
  for (let i = 0; i < totalFrames; i += 1) {
    await page.evaluate((t) => window.__seek(t), i / fps);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
    const buf = Buffer.from(data, 'base64');
    if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain');
  }
  ff.stdin.end();
  await once(ff, 'close');
  if (ffErr && !fs.existsSync(out)) throw new Error(ffErr);
  await context.close();
  console.log(`[${name}] rendered ${totalFrames} frames at ${fps} fps · ${probe(out).toFixed(2)}s`);
  return out;
}

export async function moveTo(page, x, y, ms = 700) {
  const start = await page.evaluate(() => {
    const c = document.querySelector('#fx .fx-cur');
    const m = new DOMMatrixReadOnly(getComputedStyle(c).transform);
    return { x: m.m41 + 4, y: m.m42 + 3 };
  });
  const real = ms * SLOW;
  const steps = Math.max(14, Math.round(real / 16));
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    await page.mouse.move(start.x + (x - start.x) * e, start.y + (y - start.y) * e);
    await page.waitForTimeout(real / steps);
  }
}

export async function clickAt(page, selector, { ms = 700, settle = 400 } = {}) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  await moveTo(page, box.x + box.width / 2, box.y + box.height / 2, ms);
  await page.mouse.down();
  await page.waitForTimeout(80);
  await page.mouse.up();
  await page.waitForTimeout(settle * SLOW);
}

export async function clickText(page, text, { ms = 600, settle = 500 } = {}) {
  const box = await page.getByText(text, { exact: false }).first().boundingBox();
  if (!box) throw new Error(`no box for text ${text}`);
  await moveTo(page, box.x + box.width / 2, box.y + box.height / 2, ms);
  await page.mouse.down();
  await page.waitForTimeout(80);
  await page.mouse.up();
  await page.waitForTimeout(settle * SLOW);
}

export async function glide(page, top, ms = 1200) {
  const real = ms * SLOW;
  await page.evaluate(
    ([y, d]) => {
      const start = window.scrollY;
      const t0 = performance.now();
      const step = () => {
        const p = Math.min(1, (performance.now() - t0) / d);
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        window.scrollTo(0, start + (y - start) * e);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    [top, real],
  );
  await page.waitForTimeout(real + 80);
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
