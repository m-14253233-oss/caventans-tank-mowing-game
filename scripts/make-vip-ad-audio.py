#!/usr/bin/env python3
"""Deterministic 15-second synth/electric-car ad soundtrack; no external samples."""
import math
import random
import struct
import sys
import wave
from array import array

RATE = 48000
DURATION = 15.0
N = int(RATE * DURATION)
random.seed(29)
left = [0.0] * N
right = [0.0] * N

def add_sample(i, value, pan=0.0):
    if 0 <= i < N:
        left[i] += value * (1.0 - max(0.0, pan))
        right[i] += value * (1.0 + min(0.0, pan))

def add_tone(start, dur, freq0, freq1=None, amp=0.2, waveform='sine', pan=0.0, attack=0.01, release=0.08):
    i0 = max(0, int(start * RATE)); count = min(N - i0, int(dur * RATE))
    if count <= 0: return
    if freq1 is None: freq1 = freq0
    phase = 0.0
    f0 = 2.0 * math.pi * freq0 / RATE
    f1 = 2.0 * math.pi * freq1 / RATE
    for j in range(count):
        p = j / max(1, count - 1)
        phase += f0 + (f1 - f0) * p
        env = min(1.0, j / max(1.0, attack * RATE), (count - 1 - j) / max(1.0, release * RATE))
        if waveform == 'saw': v = 2.0 * ((phase / (2.0 * math.pi)) % 1.0) - 1.0
        elif waveform == 'square': v = 1.0 if math.sin(phase) >= 0 else -1.0
        else: v = math.sin(phase)
        add_sample(i0 + j, amp * max(0.0, env) * v, pan)

def add_noise(start, dur, amp, pan=0.0, decay=0.07, low=0.0):
    i0 = max(0, int(start * RATE)); count = min(N - i0, int(dur * RATE))
    last = 0.0
    for j in range(count):
        v = random.uniform(-1.0, 1.0)
        if low:
            last += low * (v - last); v = last
        env = math.exp(-j / max(1.0, decay * RATE))
        add_sample(i0 + j, amp * env * v, pan)

# Forward-driving four-on-the-floor electronic bed, with a harmonic progression.
bpm = 120.0
beat = 60.0 / bpm
roots = [55.0, 65.41, 73.42, 82.41]
arp = [0, 7, 12, 7, 3, 10, 15, 10]
for step in range(int(DURATION / (beat / 2)) + 1):
    t = step * beat / 2
    if t >= DURATION: break
    bar = int(t / (beat * 4)) % len(roots)
    root = roots[bar]
    note = root * (2 ** (arp[step % len(arp)] / 12.0)) * 2
    add_tone(t, 0.22, note, amp=0.055, waveform='saw', pan=(-0.18 if step % 2 else 0.18), attack=0.008, release=0.06)
    add_tone(t, 0.31, root, amp=0.08, waveform='sine', attack=0.008, release=0.11)
for beat_i in range(int(DURATION / beat) + 1):
    t = beat_i * beat
    if t >= DURATION: break
    # Kick with a fast pitch drop.
    add_tone(t, 0.22, 105.0, 44.0, amp=0.26, waveform='sine', attack=0.001, release=0.12)
    add_noise(t + 0.18, 0.09, 0.045, pan=(-0.2 if beat_i % 2 else 0.2), decay=0.025, low=0.08)
    # Bright closed hi-hat on the off-beat.
    add_noise(t + beat / 2, 0.075, 0.045, pan=(0.32 if beat_i % 2 else -0.32), decay=0.035, low=0.015)
    if beat_i % 2 == 1:
        add_tone(t, 0.18, 185.0, amp=0.042, waveform='triangle', attack=0.005, release=0.12)

# Electric motor climb at the hook and an energetic rise at each beat transition.
add_tone(0.0, 1.35, 58.0, 192.0, amp=0.11, waveform='saw', pan=-0.12, attack=0.025, release=0.24)
add_tone(12.1, 1.45, 84.0, 210.0, amp=0.095, waveform='saw', pan=0.1, attack=0.03, release=0.25)
for t in [2.86, 5.86, 8.86, 11.86, 14.55]:
    add_noise(t, 0.48, 0.095, pan=(-0.18 if int(t) % 2 else 0.18), decay=0.25, low=0.18)
    add_tone(t + 0.05, 0.36, 620.0, 170.0, amp=0.055, waveform='sine', pan=0.08, attack=0.01, release=0.18)
# Gold chimes coincide with the +300 reward beat and final CTA.
for start, freq in [(9.0, 880.0), (9.12, 1320.0), (12.15, 990.0), (14.3, 1174.66), (14.48, 1568.0)]:
    add_tone(start, 0.72, freq, amp=0.105, waveform='sine', pan=0.08, attack=0.004, release=0.48)

peak = max(max(abs(v) for v in left), max(abs(v) for v in right), 1e-6)
gain = min(0.88 / peak, 2.6)
path = sys.argv[1] if len(sys.argv) > 1 else '/tmp/vip-ad-audio.wav'
with wave.open(path, 'wb') as out:
    out.setnchannels(2); out.setsampwidth(2); out.setframerate(RATE)
    pcm = array('h')
    for l, r in zip(left, right):
        pcm.append(int(max(-1.0, min(1.0, l * gain)) * 32767))
        pcm.append(int(max(-1.0, min(1.0, r * gain)) * 32767))
    out.writeframes(pcm.tobytes())
print(f'Wrote {path} ({DURATION:.1f}s, stereo, {RATE} Hz)')