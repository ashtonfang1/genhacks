import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { FF, FP, ROOT } from './lib.mjs';

const ORDER = ['title', 'problem', 'plan', 'conditions', 'job', 'ask', 'guide', 'print', 'end'];
const FADE = 0.7;
const VO = { title: '01', problem: '02', plan: '03', conditions: '04', job: '05', ask: '06', guide: '07', print: '08', end: '09' };
const LEADS = {
  title: 1.2,
  problem: 1.0,
  plan: 1.0,
  conditions: 1.0,
  job: 1.0,
  ask: 0.9,
  guide: 0.9,
  print: 1.0,
  end: 1.6,
};

const probe = (file) =>
  Number(
    execFileSync(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
      .toString()
      .trim(),
  );

const durations = {};
for (const name of ORDER) {
  const file = path.join(ROOT, 'seg', `${name}.mp4`);
  if (!fs.existsSync(file)) throw new Error(`missing segment ${name}`);
  durations[name] = probe(file);
  if (durations[name] < 2) throw new Error(`segment ${name} is too short`);
}

const starts = [];
let cursor = 0;
for (const name of ORDER) {
  starts.push(cursor);
  cursor += durations[name] - FADE;
}
const total = cursor + FADE;

execFileSync(
  '/tmp/pdfenv/bin/python',
  [
    new URL('./audio.py', import.meta.url).pathname,
    path.join(ROOT, 'music.wav'),
    total.toFixed(2),
    starts.map((value) => value.toFixed(2)).join(','),
  ],
  { stdio: 'inherit' },
);

const inputs = [];
for (const name of ORDER) inputs.push('-i', path.join(ROOT, 'seg', `${name}.mp4`));
for (const name of ORDER) inputs.push('-i', path.join(ROOT, 'vo2', `${VO[name]}.mp3`));
inputs.push('-i', path.join(ROOT, 'music.wav'));

const filters = [];
let last = '[0:v]';
for (let i = 1; i < ORDER.length; i += 1) {
  const offset = starts[i];
  const out = i === ORDER.length - 1 ? '[vx]' : `[v${i}]`;
  filters.push(
    `${last}[${i}:v]xfade=transition=fade:duration=${FADE}:offset=${offset.toFixed(3)}${out}`,
  );
  last = out;
}

filters.push(
  `[vx]eq=saturation=1.06:gamma=1.02,colorbalance=rs=0.03:gs=0.008:bs=-0.03,` +
    `fade=t=in:st=0:d=0.8,fade=t=out:st=${(total - 1.3).toFixed(2)}:d=1.3[vout]`,
);

const audioOut = [];
ORDER.forEach((name, index) => {
  const delayMs = Math.round((starts[index] + LEADS[name]) * 1000);
  filters.push(
    `[${ORDER.length + index}:a]aresample=48000,adelay=${delayMs}|${delayMs}[a${index}]`,
  );
  audioOut.push(`[a${index}]`);
});
filters.push(`${audioOut.join('')}amix=inputs=${ORDER.length}:normalize=0[vo]`);
filters.push(`[vo][${ORDER.length * 2}:a]amix=inputs=2:normalize=0:weights='1 0.30'[mixed]`);
filters.push('[mixed]loudnorm=I=-16:TP=-1.5:LRA=11[aout]');

const output = path.join(ROOT, 'demo.mp4');
execFileSync(
  FF,
  [
    '-y',
    ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', '[vout]',
    '-map', '[aout]',
    '-t', total.toFixed(3),
    '-r', '30',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '23',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-movflags', '+faststart',
    output,
  ],
  { stdio: 'inherit' },
);

const published = new URL('../../docs/demo.mp4', import.meta.url).pathname;
fs.copyFileSync(output, published);
console.log(`copied to ${published}`);

const timeline = {
  total: Number(total.toFixed(2)),
  fade: FADE,
  scenes: ORDER.map((name, index) => ({
    name,
    start: Number(starts[index].toFixed(2)),
    duration: Number(durations[name].toFixed(2)),
    vo: Number((starts[index] + LEADS[name]).toFixed(2)),
  })),
};
fs.writeFileSync(path.join(ROOT, 'timeline.json'), JSON.stringify(timeline, null, 2));
console.log(JSON.stringify(timeline, null, 2));
console.log(`wrote ${output} · ${probe(output).toFixed(2)}s`);
