import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { FF, ROOT, probe } from './lib.mjs';
import { SCENES, FADE } from './plan.mjs';

const starts = [];
let cursor = 0;
for (const s of SCENES) {
  starts.push(cursor);
  cursor += s.dur - FADE;
}
const total = cursor + FADE;

for (const s of SCENES) {
  const file = path.join(ROOT, 'seg', `${s.name}.mp4`);
  if (!fs.existsSync(file)) throw new Error(`missing segment ${s.name}`);
  const d = probe(file);
  if (Math.abs(d - s.dur) > 0.12) console.warn(`[warn] ${s.name}: planned ${s.dur}s, segment ${d.toFixed(2)}s`);
  if (!fs.existsSync(path.join(ROOT, 'vo', `${s.vo}.wav`))) throw new Error(`missing voice ${s.vo}`);
}

// Original score: keys, pad, sub, air and scene transitions.
execFileSync(
  '/tmp/py/bin/python',
  [
    new URL('./audio.py', import.meta.url).pathname,
    path.join(ROOT, 'music.wav'),
    total.toFixed(2),
    starts
      .slice(1)
      .map((v) => v.toFixed(2))
      .join(','),
  ],
  { stdio: 'inherit' },
);

const M = SCENES.length;
const inputs = [];
for (const s of SCENES) inputs.push('-i', path.join(ROOT, 'seg', `${s.name}.mp4`));
for (const s of SCENES) inputs.push('-i', path.join(ROOT, 'vo', `${s.vo}.wav`));
inputs.push('-i', path.join(ROOT, 'music.wav'));

const filters = [];
let last = '[0:v]';
for (let i = 1; i < M; i += 1) {
  const out = i === M - 1 ? '[vx]' : `[v${i}]`;
  filters.push(`${last}[${i}:v]xfade=transition=fade:duration=${FADE}:offset=${starts[i].toFixed(3)}${out}`);
  last = out;
}
filters.push(
  `[vx]fade=t=in:st=0:d=0.7,fade=t=out:st=${(total - 1.5).toFixed(2)}:d=1.5,format=yuv420p[vout]`,
);

const voiceOut = [];
SCENES.forEach((s, i) => {
  const delayMs = Math.round((starts[i] + s.lead) * 1000);
  filters.push(
    `[${M + i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${delayMs}|${delayMs}[vo${i}]`,
  );
  voiceOut.push(`[vo${i}]`);
});
filters.push(`${voiceOut.join('')}amix=inputs=${M}:normalize=0:dropout_transition=0[vo]`);
filters.push('[vo]asplit=2[voMain][voKey]');
// sidechaincompress ends when its key ends, so pad the voice key to the full length;
// without it the score is cut at the last word.
filters.push(`[voKey]apad=whole_dur=${(total + 0.5).toFixed(2)}[voKeyPad]`);
filters.push(`[${M * 2}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=-8dB[m0]`);
filters.push('[m0][voKeyPad]sidechaincompress=threshold=0.007:ratio=5:attack=20:release=350:makeup=1[mduck]');
filters.push("[voMain][mduck]amix=inputs=2:normalize=0:weights='1 1'[mix]");
filters.push('[mix]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[aout]');

const output = path.join(ROOT, 'demo.mp4');
execFileSync(
  FF,
  [
    '-y', ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', '[vout]', '-map', '[aout]',
    '-t', total.toFixed(3),
    '-r', '60',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-level', '4.2',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2',
    '-movflags', '+faststart',
    output,
  ],
  { stdio: 'inherit' },
);

const published = new URL('../../docs/demo.mp4', import.meta.url).pathname;
fs.copyFileSync(output, published);
const size = fs.statSync(published).size;
console.log(`copied to ${published} · ${(size / 1e6).toFixed(1)} MB`);

const timeline = {
  total: Number(total.toFixed(2)),
  fade: FADE,
  scenes: SCENES.map((s, i) => ({
    name: s.name,
    start: Number(starts[i].toFixed(2)),
    duration: s.dur,
    vo: Number((starts[i] + s.lead).toFixed(2)),
  })),
};
fs.writeFileSync(path.join(ROOT, 'timeline.json'), JSON.stringify(timeline, null, 2));
console.log(JSON.stringify(timeline));
console.log(`wrote ${output} · ${probe(output).toFixed(2)}s · ${(size / 1e6).toFixed(1)} MB`);
