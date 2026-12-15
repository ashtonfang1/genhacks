"""Shade film voiceover — Kokoro 82M, generated locally and free.

Reads docs/film/vo/<id>.txt and writes /tmp/film2/vo/<id>.wav (24 kHz mono).
Voice: am_michael, speed 0.95. Needs the model files in /tmp/tts.

    python docs/film/tts.py [ids...]
"""

import glob
import os
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = '/tmp/film2/vo'
os.makedirs(OUT, exist_ok=True)
VOICE = 'am_michael'
SPEED = 0.95

ids = sys.argv[1:] or sorted(os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(ROOT, 'vo', '*.txt')))
kokoro = Kokoro('/tmp/tts/kokoro-v1.0.onnx', '/tmp/tts/voices-v1.0.bin')
for i in ids:
    text = open(os.path.join(ROOT, 'vo', f'{i}.txt')).read().strip()
    samples, sr = kokoro.create(text, voice=VOICE, speed=SPEED, lang='en-us')
    idx = np.where(np.abs(samples) > 0.004)[0]
    a = max(0, idx[0] - int(0.06 * sr))
    b = min(len(samples), idx[-1] + int(0.10 * sr))
    samples = samples[a:b].astype('float32')
    samples = samples / (np.max(np.abs(samples)) + 1e-9) * 0.89
    sf.write(os.path.join(OUT, f'{i}.wav'), samples, sr, subtype='PCM_16')
    print(i, 'dur', round(len(samples) / sr, 3), 'words', len(text.split()))
