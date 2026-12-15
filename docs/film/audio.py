"""Shade film score — generated with numpy only.

A warm keys arpeggio, a soft pad, sub bass, air and a riser + thump at each
scene change. Deterministic and free of licensed material.

    python audio.py out.wav <total seconds> <comma separated scene starts>
"""

import sys
import wave

import numpy as np

SR = 48000
out = sys.argv[1]
total = float(sys.argv[2])
starts = [float(x) for x in sys.argv[3].split(',') if x.strip()]
N = int(round(SR * total))
rng = np.random.default_rng(7)

BPM = 84.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
BARS = int(np.ceil(total / BAR))


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


# Chords: root, fifth, third, colour tone, top.
CH = {
    'Bm': [47, 54, 59, 61, 62],
    'G': [43, 50, 55, 59, 66],
    'D': [50, 57, 62, 66, 73],
    'A': [45, 52, 57, 59, 61],
    'Em': [52, 59, 62, 67, 71],
}
ROOT = {'Bm': 35, 'G': 31, 'D': 38, 'A': 33, 'Em': 40}
PROG = ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'A']
INTENSITY = [1.0, 0.85, 0.95, 0.8, 1.0, 0.85, 0.7, 0.8]


def add(buf, start, sig):
    s = int(round(start * SR))
    if s < 0:
        sig = sig[-s:]
        s = 0
    e = min(N, s + len(sig))
    if s >= N or e <= s:
        return
    buf[s:e] += sig[: e - s]


def fftconv(x, h):
    n = 1 << int(np.ceil(np.log2(len(x) + len(h) - 1)))
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)
    return y[: len(x)]


padL, padR = np.zeros(N), np.zeros(N)
keyL, keyR = np.zeros(N), np.zeros(N)
sub = np.zeros(N)
thump = np.zeros(N)
hatL, hatR = np.zeros(N), np.zeros(N)

for b in range(BARS):
    chord = CH[PROG[b % 8]]
    t0 = b * BAR

    # Pad: soft detuned additive voices, slow attack and release.
    dur = BAR + 0.9
    tt = np.arange(int(dur * SR)) / SR
    env = np.minimum(1, tt / 0.7) * np.minimum(1, np.maximum(0, (dur - tt)) / 0.9)
    for j, tone in enumerate(chord[:4]):
        f = hz(tone)
        amp = [1.0, 0.8, 0.62, 0.46][j]
        for buf, det, ph in ((padL, 0.9985, 0.3 * j), (padR, 1.0015, 0.7 + 0.4 * j)):
            w = 2 * np.pi * f * det * tt
            sig = np.sin(w + ph) + 0.28 * np.sin(2 * w + 0.5) + 0.1 * np.sin(3 * w + 1.1)
            add(buf, t0 - 0.15, amp * env * sig)

    # Keys: eighth-note arpeggio with a soft electric-piano decay.
    tones = [hz(m + 12) for m in chord[:4]]
    pat = [0, 1, 2, 3, 2, 1, 2, 3]
    inten = INTENSITY[b % 8]
    for k in range(8):
        if k == 7 and (b % 8) in (3, 7):
            continue
        f = tones[pat[k]]
        d = 0.85
        tk = np.arange(int(d * SR)) / SR
        e = (1 - np.exp(-tk * 500)) * np.exp(-tk * 5.2)
        w = 2 * np.pi * f * tk
        sig = (np.sin(w) + 0.34 * np.sin(2 * w) + 0.14 * np.sin(3 * w)) * e
        acc = 1.0 if k % 4 == 0 else 0.7
        pan = 0.36 if k % 2 else 0.64
        add(keyL, t0 + k * BEAT / 2, sig * inten * acc * np.cos(pan * np.pi / 2))
        add(keyR, t0 + k * BEAT / 2, sig * inten * acc * np.sin(pan * np.pi / 2))

    # Sub bass on beats 1 and 3.
    f = hz(ROOT[PROG[b % 8]])
    for j in range(2):
        d = BEAT * 1.5
        ts = np.arange(int(d * SR)) / SR
        e = (1 - np.exp(-ts / 0.035)) * np.exp(-ts * 1.5)
        add(sub, t0 + j * 2 * BEAT, np.sin(2 * np.pi * f * ts) * e)

    # Heartbeat thump at the bar line.
    d = 0.5
    ts = np.arange(int(d * SR)) / SR
    fr = 46 + 26 * np.exp(-ts * 12)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    add(thump, t0, np.sin(ph) * np.exp(-ts * 8.5))

    # Shaker: quiet eighth-note noise ticks, accented on the off-beats.
    for k in range(8):
        d = 0.055
        ts = np.arange(int(d * SR)) / SR
        nz = rng.standard_normal(len(ts))
        nz = np.diff(nz, prepend=0.0)
        nz2 = np.diff(nz, prepend=0.0)
        e = np.exp(-ts * 70)
        g = (1.0 if k % 2 else 0.55) * inten
        pan = 0.4 if k % 2 else 0.6
        add(hatL, t0 + k * BEAT / 2, nz2 * e * g * np.cos(pan * np.pi / 2))
        add(hatR, t0 + k * BEAT / 2, nz2 * e * g * np.sin(pan * np.pi / 2))

# Air: very quiet band-limited noise with a slow swell.
noise = rng.standard_normal(N)
spec = np.fft.rfft(noise)
freqs = np.fft.rfftfreq(N, 1 / SR)
band = np.clip((freqs - 350) / 700, 0, 1) * np.clip((5200 - freqs) / 1600, 0, 1)
air = np.fft.irfft(spec * band, N)
air /= np.max(np.abs(air)) + 1e-9
t = np.arange(N) / SR
air *= 0.5 + 0.5 * np.sin(2 * np.pi * 0.021 * t + 0.8)

# Reverb for the keys: decaying filtered noise impulse response.
ir_len = int(1.9 * SR)
ti = np.arange(ir_len) / SR
irL = rng.standard_normal(ir_len) * np.exp(-ti * 3.4)
irR = rng.standard_normal(ir_len) * np.exp(-ti * 3.4)
for ir in (irL, irR):
    sp = np.fft.rfft(ir)
    f = np.fft.rfftfreq(ir_len, 1 / SR)
    sp *= 1 / (1 + (f / 3200) ** 2)
    ir[:] = np.fft.irfft(sp, ir_len)
    ir /= np.sqrt(np.sum(ir * ir)) + 1e-9
wetL = fftconv(keyL, irL)
wetR = fftconv(keyR, irR)

keysL = keyL * 0.085 + wetL * 0.045
keysR = keyR * 0.085 + wetR * 0.045

# Transitions: a soft riser into each scene and a low thump on the cut.
fxL, fxR = np.zeros(N), np.zeros(N)
for s in starts[1:]:
    d = 1.2
    ts = np.arange(int(d * SR)) / SR
    nz = rng.standard_normal(len(ts))
    sp = np.fft.rfft(nz)
    f = np.fft.rfftfreq(len(ts), 1 / SR)
    sp *= np.clip((f - 250) / 500, 0, 1) * np.clip((4200 - f) / 1800, 0, 1)
    rise = np.fft.irfft(sp, len(ts))
    rise /= np.max(np.abs(rise)) + 1e-9
    rise *= (ts / d) ** 2.4 * 0.11
    add(fxL, s - d, rise * 0.92)
    add(fxR, s - d, rise)
    d2 = 0.9
    ts2 = np.arange(int(d2 * SR)) / SR
    fr = 40 + 30 * np.exp(-ts2 * 9)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    hit = np.sin(ph) * np.exp(-ts2 * 5.5) * 0.24
    add(fxL, s, hit)
    add(fxR, s, hit)

L = keysL + wetL * 0 + padL * 0.075 + sub * 0.2 + thump * 0.17 + hatL * 0.013 + air * 0.016 + fxL
R = keysR + padR * 0.075 + sub * 0.2 + thump * 0.17 + hatR * 0.013 + air * 0.016 + fxR

# Gentle master fades and level.
fade = np.clip(t / 1.5, 0, 1) * np.clip((total - t) / 3.0, 0, 1)
L *= fade
R *= fade
rms = np.sqrt(np.mean((L * L + R * R) / 2))
scale = 0.05 / (rms + 1e-9)
L *= scale
R *= scale
peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
if peak > 0.72:
    L *= 0.72 / peak
    R *= 0.72 / peak

pcm = np.stack([L, R], axis=1)
pcm = (np.clip(pcm, -1, 1) * 32767).astype('<i2')
with wave.open(out, 'wb') as handle:
    handle.setnchannels(2)
    handle.setsampwidth(2)
    handle.setframerate(SR)
    handle.writeframes(pcm.tobytes())
print(f'wrote {out} · {total:.2f}s · bars {BARS} · rms {rms * scale:.4f} · peak {max(np.max(np.abs(L)), np.max(np.abs(R))):.3f}')
