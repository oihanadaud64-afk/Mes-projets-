"""Son de la série « Dans cette ville… » : boucle musicale originale (synthèse) + bruitages + mixage.
- musique : 75 bpm, D – A – Bm – G (4 temps chacun) = 12,8 s, piano doux + clochette + pad chaud,
  boucle sans couture (fondu enchaîné 120 ms). Identique pour tous les épisodes.
- bruitages synthétisés : pop, whoosh, impact, poof, tintement, swell.
"""
import numpy as np, wave, json, os

SR = 44100
rng = np.random.default_rng(7)


def note(n):  # n = numéro MIDI
    return 440.0 * 2 ** ((n - 69) / 12)


def env_adsr(n, a, d, s, r, sus_len):
    t = np.arange(n) / SR
    e = np.where(t < a, t / a, np.where(t < a + d, 1 - (1 - s) * (t - a) / d, s))
    rel = a + d + sus_len
    e = np.where(t > rel, s * np.exp(-(t - rel) / r), e)
    return e


def piano(freq, dur, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * freq * k * t) * (0.6 ** (k - 1)) * np.exp(-t * (1.6 + k * 0.9)) for k in range(1, 6))
    y *= np.minimum(t / 0.004, 1)
    return y * vel


def bell(freq, dur, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 5)
         + 0.15 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t * 9))
    return y * np.exp(-t * 2.2) * np.minimum(t / 0.002, 1) * vel


def pad(freqs, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    y = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0.0, 0.13):
            ph = rng.uniform(0, 2 * np.pi)
            saw = sum(np.sin(2 * np.pi * (f + det) * k * t + ph) / k for k in range(1, 7))
            y += saw
    # filtre passe-bas simple (moyenne glissante) pour un son chaud
    k = 40; y = np.convolve(y, np.ones(k) / k, mode='same')
    e = np.minimum(t / 0.6, 1) * np.minimum((dur - t) / 0.6, 1)
    return y * e / (len(freqs) * 3)


def add(buf, sig, at):
    i = int(at * SR); j = min(len(buf), i + len(sig))
    if i < len(buf):
        buf[i:j] += sig[: j - i]


def music_loop():
    bpm = 75; beat = 60 / bpm; bar = 4 * beat
    chords = [  # (basse, accord pad, arpège)
        (50, [62, 66, 69], [62, 66, 69, 74]),   # D
        (45, [61, 64, 69], [61, 64, 69, 73]),   # A
        (47, [62, 66, 71], [62, 66, 71, 74]),   # Bm
        (43, [62, 67, 71], [59, 62, 67, 71]),   # G
    ]
    L = 4 * bar; X = 0.12
    buf = np.zeros(int((L + 3) * SR))
    for i, (bass, triad, arp) in enumerate(chords):
        t0 = i * bar
        add(buf, 0.55 * piano(note(bass), bar + 1.5, 0.9), t0)
        add(buf, 0.35 * pad([note(m - 12) for m in triad], bar + 0.6), t0 - 0.3 if t0 > 0 else 0)
        for b in range(8):  # croches piano douces
            m = arp[[0, 1, 2, 3, 2, 1, 2, 3][b]]
            add(buf, 0.18 * piano(note(m), 1.8, 0.8 if b % 2 == 0 else 0.55), t0 + b * beat / 2)
        for b, m in ((0, arp[3] + 12), (2.5, arp[2] + 12)):  # clochette
            add(buf, 0.10 * bell(note(m), 2.5), t0 + b * beat)
    # boucle sans couture : les résonances qui dépassent la fin sont réinjectées au début
    loop = buf[: int(L * SR)].copy()
    tail = buf[int(L * SR):]
    loop[: len(tail)] += tail
    loop /= np.abs(loop).max()
    return loop * 0.8


# ---------- bruitages ----------
def sfx_pop():
    t = np.arange(int(0.09 * SR)) / SR
    f = 900 * np.exp(-t * 30) + 300
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 45) * 0.8


def sfx_whoosh(d=0.22):
    n = int(d * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    k = 25; noise = np.convolve(noise, np.ones(k) / k, 'same')
    e = np.sin(np.pi * t / d) ** 2
    return noise * e * 1.4


def sfx_impact():
    t = np.arange(int(0.5 * SR)) / SR
    f = 120 * np.exp(-t * 8) + 40
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    click = rng.standard_normal(len(t)) * np.exp(-t * 60) * 0.5
    return (body + click) * 0.9


def sfx_poof():
    n = int(0.45 * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n); k = 60
    noise = np.convolve(noise, np.ones(k) / k, 'same')
    return noise * np.exp(-t * 7) * np.minimum(t / 0.01, 1) * 4


def sfx_ding():
    return 0.5 * (bell(note(88), 1.2) + 0.6 * bell(note(95), 1.2))


def sfx_swell(d=1.6):
    n = int(d * SR); t = np.arange(n) / SR
    y = pad([note(62), note(66), note(69), note(74)], d)
    return y * (t / d) ** 2 * 3


def sfx_cell():  # porte de cellule métallique
    t = np.arange(int(0.6 * SR)) / SR
    y = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * dmp) for f, dmp in ((210, 9), (523, 12), (1290, 18), (2210, 25)))
    return (y / 3 + rng.standard_normal(len(t)) * np.exp(-t * 40) * 0.5) * 0.8


SFX = {'pop': sfx_pop, 'whoosh': sfx_whoosh, 'impact': sfx_impact, 'poof': sfx_poof,
       'ding': sfx_ding, 'swell': sfx_swell, 'cellule': sfx_cell}


def read_wav(p):
    with wave.open(p) as w:
        y = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        assert w.getframerate() == SR
    return y


def write_wav(p, y):
    y = np.clip(y, -1, 1)
    st = np.stack([y, y], 1) if y.ndim == 1 else y
    with wave.open(p, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


def db(x):
    return 10 ** (x / 20)


def mix(ep, duration, events, loop_path):
    """events = [(temps, nom_bruitage, gain_dB)]"""
    n = int(duration * SR)
    voice = np.zeros(n); v = read_wav(f'{ep}/voix.wav'); voice[: min(n, len(v))] = v[:n]
    loop = read_wav(loop_path)
    mus = np.tile(loop, n // len(loop) + 1)[:n]
    # ducking : la musique baisse quand la voix parle (enveloppe lissée)
    env = np.convolve(np.abs(voice), np.ones(2205) / 2205, 'same')
    duck = np.clip(env / (env.max() * 0.25), 0, 1)
    duck = np.convolve(duck, np.ones(8820) / 8820, 'same')
    mus = mus * db(-16) * (1 - 0.45 * duck)            # ≈ 16–21 dB sous la voix
    fx = np.zeros(n)
    for t, name, g in events:
        add(fx, SFX[name]() * db(g), t)
    out = voice + mus + fx
    fade = int(0.8 * SR); out[-fade:] *= np.linspace(1, 0, fade)
    return out


if __name__ == '__main__':
    import sys
    here = os.path.dirname(os.path.abspath(__file__))
    p = os.path.join(here, '..', 'assets', 'boucle_serie.wav')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    y = music_loop()
    with wave.open(p, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype(np.int16).tobytes())
    print('boucle', len(y) / SR, 's ->', p)
