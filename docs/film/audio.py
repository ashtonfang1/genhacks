"""Generates the film score: a slow pad, a low pulse and air, with a riser and a
thump at each scene change. Uses only numpy, so the score is reproducible and
free of licensed material.

    python audio.py out.wav <total seconds> <comma separated scene starts>
"""

import sys
import wave

import numpy as np

SR = 48000
out = sys.argv[1]
total = float(sys.argv[2])
starts = [float(x) for x in sys.argv[3].split(',') if x.strip()]
n = int(round(SR * total))
t = np.arange(n) / SR


def write(path, data):
    pcm = (np.clip(data, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as handle:
        handle.setnchannels(2)
        handle.setsampwidth(2)
        handle.setframerate(SR)
        handle.writeframes(pcm.tobytes())


# Warm pad in A, five voices.
pad = np.zeros(n)
for freq, amp, phase in [
    (55.0, 0.30, 0.0),
    (82.407, 0.20, 0.4),
    (110.0, 0.12, 1.1),
    (164.814, 0.06, 2.0),
    (220.0, 0.03, 0.7),
]:
    pad += amp * np.sin(2 * np.pi * freq * t + phase)
pad *= 0.55 + 0.45 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.037 * t - 1.2))

# Air: band filtered noise, very low.
rng = np.random.default_rng(11)
noise = rng.standard_normal(n)
spectrum = np.fft.rfft(noise)
freqs = np.fft.rfftfreq(n, 1 / SR)
band = np.clip((freqs - 500) / 700, 0, 1) * np.clip((5500 - freqs) / 1500, 0, 1)
air = np.fft.irfft(spectrum * band, n)
air /= np.max(np.abs(air)) + 1e-9
air *= 0.055 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.019 * t + 1.0))

# A soft pulse every two seconds.
pulse = np.zeros(n)
for k in range(int(total / 2) + 1):
    start = int(k * 2 * SR)
    if start >= n:
        break
    length = min(int(0.32 * SR), n - start)
    tt = np.arange(length) / SR
    pulse[start:start + length] += 0.20 * np.sin(2 * np.pi * 57 * tt) * np.exp(-tt * 13)

# A quiet tick every four seconds.
tick = np.zeros(n)
for k in range(int(total / 4) + 1):
    start = int(k * 4 * SR + 0.5 * SR)
    if start >= n:
        break
    length = min(int(0.06 * SR), n - start)
    tt = np.arange(length) / SR
    tick[start:start + length] += 0.05 * np.sin(2 * np.pi * 1800 * tt) * np.exp(-tt * 90)

music = pad * 0.6 + pulse + air + tick

# Riser and thump at each scene change.
fx = np.zeros(n)
for scene in starts[1:]:
    rise = int(0.9 * SR)
    start = int((scene - 0.9) * SR)
    if start >= 0 and start + rise <= n:
        sweep = rng.standard_normal(rise)
        sweep *= np.linspace(0, 0.20, rise) ** 2
        fx[start:start + rise] += sweep
    start = int(scene * SR)
    length = min(int(0.5 * SR), n - start)
    if start + length <= n:
        tt = np.arange(length) / SR
        fx[start:start + length] += 0.26 * np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 9)

mix = music + fx
mix *= np.clip(t / 3.0, 0, 1) * np.clip((total - t) / 5.0, 0, 1)
mix *= 0.35 / (np.max(np.abs(mix)) + 1e-9)

# A little width: the right channel is a few milliseconds late.
delay = int(0.008 * SR)
right = np.concatenate([np.zeros(delay), mix[:-delay]]) * 0.98
write(out, np.stack([mix, right], axis=1))
print(f"wrote {out} · {total:.2f}s")
