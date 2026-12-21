"""Render the two prologue stems locally with Python, numpy, scipy and ffmpeg.
No samples. Times are seconds from New Game's first black frame.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal

RATE = 32000
LENGTH = 27.2
OUTPUT = Path(__file__).resolve().parents[1] / "public/assets/audio"
rng = np.random.default_rng(316)
music = np.zeros((int(LENGTH * RATE), 2))
fx = np.zeros_like(music)
tau = 2 * np.pi


def clock(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def pitch(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def wave(hz):
    return np.sin(tau * np.cumsum(hz) / RATE)


def envelope(t, attack, release):
    return np.clip(t / attack, 0, 1) * np.clip((t[-1] - t) / release, 0, 1)


def wind(t, low, high):
    band = signal.butter(2, [low, high], fs=RATE, btype="bandpass", output="sos")
    a = signal.sosfilt(band, rng.standard_normal(len(t)))
    return a / a.std()


def mix(stem, start, audio, pan=0):
    offset = round(start * RATE)
    dest = stem[offset:offset + len(audio)]
    dest += audio[:len(dest), None] * np.sqrt([1 - pan, 1 + pan])


def bow(start, duration, note, gain, attack=.53):
    t = clock(duration)
    env = envelope(t, attack, min(.48, duration * .35)) ** 1.4
    for pan in [-.78, -.3, .32, .79]:
        vibrato = .003 * np.sin(tau * rng.uniform(4, 5) * t + rng.random() * 6)
        freq = pitch(note) * (1 + .008 * pan + vibrato)
        phase = tau * np.cumsum(freq) / RATE + rng.random() * 6
        voice = sum(np.sin(h * phase) / h ** 1.65 for h in range(1, 9))
        mix(music, start, .42 * gain * voice * env, pan)


def bell(stem, start, note, gain, pan=0, duration=2.6):
    t = clock(duration)
    voice = sum(np.sin(tau * pitch(note) * h * t) * np.exp(-t * h * 1.8) / h
                for h in [1, 2.005, 3.96, 5.42])
    mix(stem, start, voice * gain * envelope(t, .009, .33), pan)


def drum(stem, start, gain, pitch_drop=1):
    t = clock(1.8)
    skin = wave((47 + 96 * np.exp(-t * 32)) * pitch_drop)
    hit = wind(t, 75, 950) * .42 * np.exp(-t * 19)
    mix(stem, start, gain * (skin * np.exp(-t * 3.7) + hit) * envelope(t, .003, .42))


# Last Light. A three-note call against a D pedal. The upper parts climb
# while the bass falls away. Leave space for the last thought after the blast.
for start, length, chord in [
    (0, 4.7, (38, 50, 57, 65)), (3.62, 3.8, (34, 53, 57, 62)),
    (6.55, 2.15, (31, 50, 58, 65)), (8.14, 2.58, (33, 52, 58, 61)),
    (10.32, 2.25, (26, 45, 53, 62)), (11.7, 4.55, (27, 46, 55, 62)),
    (15.4, 2.26, (34, 53, 57, 65)), (16.97, 1.6, (36, 55, 62, 67)),
    (18, 1.25, (33, 52, 61, 70))
]:
    for note, gain in zip(chord, [.22, .135, .095, .068]):
        bow(start, length, note, gain)

for start, note in [(0.38, 74), (1.53, 69), (2.71, 72), (3.87, 65),
                    (12.3, 62), (13.8, 63), (15.43, 69), (16.2, 74),
                    (16.97, 77), (17.74, 79), (18.48, 81), (19.2, 86),
                    (21.78, 74), (22.55, 69), (24.47, 66), (25.13, 69), (25.8, 76)]:
    bell(music, start, note, .085 if start > 20 else .145, np.sin(start) * .45)

for start, pattern, step in [(3.85, [50, 57, 65, 62, 50, 57, 65, 69], .36),
                             (6.73, [43, 50, 58, 62, 45, 52, 58, 61, 64, 70], .36),
                             (15.36, [46, 53, 57, 65, 48, 55, 62, 67, 57, 61, 64, 69, 73, 76, 81, 85], .24)]:
    for i, note in enumerate(pattern):
        bell(music, start + i * step, note, .084, (-1)**i * .46, .76)

for start in [3.84, 5.28, 6.72, 7.44, 8.16, 8.88, 9.6, 9.96, 10.34, 11.84, 13.32, 14.8,
              15.53, 16.26, 16.99, 17.72, 18.08, 18.44, 18.8, 19.16]:
    drum(music, start, .21)
bow(24.4, 2.76, 50, .098)
bow(24.45, 2.65, 57, .067)

# Fire bed, close crackles and displaced air at the bottom of each downstroke.
t = clock(16.9)
mix(fx, 2.34, (.033 * wind(t, 35, 169) + .006 * wind(t, 540, 5500)) *
    envelope(t, 2, .13) * (1 + .24 * np.sin(t * 4.6)))
for start in rng.uniform(3.4, 19.05, 193):
    t = clock(.085)
    crack = wind(t, 1000, 6600) * np.exp(-t * rng.uniform(60, 340))
    mix(fx, start, crack * rng.uniform(.007, .06), rng.uniform(-.9, .9))

for start in [6.41, 7.8, 9.28, 15.56]:
    t = clock(.98)
    mix(fx, start, (.097 * wind(t, 40, 174) + .016 * wind(t, 228, 1360)) *
        envelope(t, .46, .53)**2, .38 * np.sin(start * 4))

# Ashling's throat. A rasp with two resonances above a falling, uneven growl.
t = clock(2.08)
freq = np.interp(t, [0, .46, .8, 1.66, 2.08], [49, 86, 79, 46, 31])
phase = np.cumsum(freq + 4 * np.sin(63 * t) + 2.7 * wind(t, 8, 80)) * tau / RATE
vocal = sum(np.sin(phase*h) * (1 if h in (2, 5, 11) else .3) for h in range(1, 15))
mix(fx, 8.22, (.13 * np.tanh(vocal) + .036 * wind(t, 205, 772)) * envelope(t, .51, .52))
t = clock(1.67)
mix(fx, 9.66, (.089 * wind(t, 52, 360) + .027 * wind(t, 411, 4200)) *
    envelope(t, .59, 1.07), -.34)

# Split timber, two smothered interruptions in the accusation and the
# inward chimes of the vessel. The final pulse drops to near silence.
for start, gain in [(10.35, 1), (19.18, .84)]:
    drum(fx, start, .63 * gain, .84)
    t = clock(1.34)
    mix(fx, start, (.129 * wind(t, 50, 840) + .075 * wind(t, 1350, 8900)) *
        gain * np.exp(-t * 5.1) * envelope(t, .006, .36))
for start in rng.uniform(10.39, 11.25, 35):
    t = clock(.1)
    mix(fx, start, .12 * wind(t, 355, 1840) * np.exp(-t * 60), rng.uniform(-1, 1))
for start in [12.52, 14.79]:
    t = clock(.35)
    mix(fx, start, .063 * wind(t, 90, 1300) * (np.sin(99*t) > 0) * envelope(t, .1, .24))
for i in range(14):
    bell(fx, 16.73 + i*.165, [74, 77, 81, 84, 86, 89, 93][i//2], .049, (-1)**i*.69, .75)
t = clock(1.28)
mix(fx, 17.92, .058 * wind(t, 152, 4940) * (t / 1.28)**2 * envelope(t, .9, .025))

# Open window. Each short call has its own bend and an answering bird.
for start, hz, pan in [(24.53, 2550, -.45), (24.74, 3090, -.42),
                       (25.72, 2140, .51), (25.86, 2630, .54), (26.74, 2720, -.63)]:
    t = clock(.139)
    chirp = wave(hz + 480*np.sin(35*t) + 96*np.sin(243*t))
    mix(fx, start, chirp * envelope(t, .035, .1) * .037, pan)
t = clock(2.8)
mix(fx, 24.4, wind(t, 450, 3200)*.007*envelope(t, .15, .58))


def render(name, stem, wet):
    t = clock(1.92)
    for channel in stem.T:
        ir = wind(t, 140, 3800) * np.exp(-t*3.4) * envelope(t, .052, .33)
        channel += wet * signal.fftconvolve(channel, ir / np.linalg.norm(ir))[:len(channel)]
    audio = np.tanh(stem * 1.45) * .86
    audio *= envelope(clock(LENGTH), .01, .33)[:, None]
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE),
                    '-ac', '2', '-i', '-', '-map_metadata', '-1', '-b:a', '96k',
                    str(OUTPUT / (name + '.mp3'))], input=audio.astype('<f4').tobytes(), check=True)


render("prologue-score", music, .35)
render("prologue-effects", fx, .17)
