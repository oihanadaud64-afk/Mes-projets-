"""Voix off locale : modèle Piper fr_FR « tom » (ONNX) piloté par phonèmes IPA écrits à la main.
Entrée : episodes/<ep>/phrases.json = [[ [mot, ipa], ... ], ...]
Sortie : voix.wav + timings.json (horaires par mot et par phrase).
Usage : python3 tools/tts.py chemin/fr_FR-tom-medium.onnx episodes/<ep>
"""
import json, sys, wave
import numpy as np, onnxruntime as ort

MODEL, EP = sys.argv[1], sys.argv[2]
SPEED = 1.25          # débit ×1,25 (cf. prompt)
LEAD, GAP = 0.35, 0.02

cfg = json.load(open(MODEL + '.json'))
pmap = cfg['phoneme_id_map']
SR = cfg['audio']['sample_rate']
sess = ort.InferenceSession(MODEL)


def ids(ph):
    out = pmap['^'] + pmap['_']
    for ch in ph:
        if ch not in pmap:
            raise SystemExit(f'phonème inconnu {ch!r} dans {ph}')
        out += pmap[ch] + pmap['_']
    return out + pmap['$']


def synth(ph):
    x = np.array([ids(ph)], dtype=np.int64)
    a = sess.run(None, {'input': x, 'input_lengths': np.array([x.shape[1]], np.int64),
                        'scales': np.array([0.6, 1 / SPEED, 0.75], np.float32)})[0].squeeze()
    nz = np.nonzero(np.abs(a) > 0.02 * np.abs(a).max())[0]   # coupe les blancs de bord
    return a[max(nz[0] - 200, 0): nz[-1] + 800]


VOW = set('aeiouyɑɛɔœəøɥ')
sentences = json.load(open(f'{EP}/phrases.json'))
audio, t, words, sents = [np.zeros(int(LEAD * SR))], LEAD, [], []
for s in sentences:
    a = synth(' '.join(w[1] for w in s))
    dur = len(a) / SR
    weights = [sum(1 for c in w[1] if c.isalpha()) + 2 * sum(1 for c in w[1] if c in VOW) + 1 for w in s]
    tot, cur = sum(weights), t
    for (txt, _), wt in zip(s, weights):
        d = dur * wt / tot
        words.append({'mot': txt, 'debut': round(cur, 3), 'fin': round(cur + d, 3)})
        cur += d
    sents.append({'texte': ' '.join(w[0] for w in s), 'debut': round(t, 3), 'fin': round(t + dur, 3)})
    audio += [a, np.zeros(int(GAP * SR))]
    t += dur + GAP

y = np.concatenate(audio)
y = y / np.abs(y).max() * 0.9
with wave.open(f'{EP}/voix.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((y * 32767).astype(np.int16).tobytes())
json.dump({'duree': round(t, 3), 'mots': words, 'phrases': sents},
          open(f'{EP}/timings.json', 'w'), ensure_ascii=False, indent=1)
print('durée voix', round(t, 2), 's,', len(words), 'mots')
