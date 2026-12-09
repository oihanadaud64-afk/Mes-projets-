"""Voix off locale : modèles Piper français (ONNX) pilotés par phonèmes IPA écrits à la main.
Entrée : episodes/<ep>/phrases.json = [[ [mot, ipa], ... ], ...]
Sortie : voix.wav (44,1 kHz) + timings.json (horaires par mot et par phrase).

Usage : python3 tools/tts.py chemin/modele.onnx episodes/<ep> [options]
  --sid N            locuteur pour un modèle multi-voix (upmc : 1 = Pierre)
  --tempo            synthèse au débit naturel puis accélération ×1,25 sans changer la hauteur
                     (par défaut : accélération dans le modèle)
  --traitement       voix « micro » : passe-haut, chaleur, présence, compression douce, petite pièce
  --bruit A,B        noise_scale, noise_w (variations d'intonation ; défaut 0.667,0.8)
  --phrases N        ne synthétise que les N premières phrases (pour les tests)
  --sortie nom       préfixe des fichiers produits (défaut : voix / timings)
"""
import json, subprocess, sys, wave
import numpy as np, onnxruntime as ort

MODEL, EP = sys.argv[1], sys.argv[2].rstrip('/')
A = sys.argv[3:]


def opt(name, default=None):
    return A[A.index(name) + 1] if name in A else default


SID = opt('--sid')
TEMPO = '--tempo' in A
TREAT = '--traitement' in A
NS, NW = map(float, opt('--bruit', '0.667,0.8').split(','))
NPHR = int(opt('--phrases', '0'))
OUT = opt('--sortie', 'voix')
SPEED = 1.25
LEAD, GAP = 0.35, 0.02
SR = 44100

cfg = json.load(open(MODEL + '.json'))
pmap = cfg['phoneme_id_map']
MSR = cfg['audio']['sample_rate']
sess = ort.InferenceSession(MODEL)


def ids(ph):
    out = pmap['^'] + pmap['_']
    for ch in ph:
        if ch not in pmap:
            raise SystemExit(f'phonème inconnu {ch!r} dans {ph}')
        out += pmap[ch] + pmap['_']
    return out + pmap['$']


def ff(a, sr_in, filt):
    """Passe un signal mono float dans ffmpeg (rééchantillonnage + filtres) -> float 44,1 kHz."""
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr_in), '-ac', '1', '-i', '-',
                          '-af', filt, '-ar', str(SR), '-f', 'f32le', '-'],
                         input=a.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def synth(ph):
    x = np.array([ids(ph)], dtype=np.int64)
    feed = {'input': x, 'input_lengths': np.array([x.shape[1]], np.int64),
            'scales': np.array([NS, 1.0 if TEMPO else 1 / SPEED, NW], np.float32)}
    if SID is not None:
        feed['sid'] = np.array([int(SID)], np.int64)
    a = sess.run(None, feed)[0].squeeze()
    filt = [f'atempo={SPEED}'] if TEMPO else []
    filt.append('aresample=44100' if MSR != SR else 'anull')
    a = ff(a, MSR, ','.join(filt))
    nz = np.nonzero(np.abs(a) > 0.02 * np.abs(a).max())[0]   # coupe les blancs de bord
    return a[max(nz[0] - 200, 0): nz[-1] + 800]


VOW = set('aeiouyɑɛɔœəøɥ')
sentences = json.load(open(f'{EP}/phrases.json'))
if NPHR:
    sentences = sentences[:NPHR]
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
if TREAT:
    # voix de narrateur : on enlève le grave inutile, on réchauffe le bas-médium, on adoucit le « métal »
    # des aigus de synthèse, on ajoute de la présence, compression douce et une pièce très discrète
    y = ff(y, SR, 'highpass=f=80,equalizer=f=180:t=q:w=1:g=3,equalizer=f=3200:t=q:w=1.2:g=2.5,'
                  'equalizer=f=7500:t=q:w=1.5:g=-4,lowpass=f=12000,'
                  'acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3,'
                  'aecho=0.9:0.85:23|41:0.12|0.07')
y = y / np.abs(y).max() * 0.9
with wave.open(f'{EP}/{OUT}.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((y * 32767).astype(np.int16).tobytes())
tname = 'timings' if OUT == 'voix' else f'timings_{OUT}'
json.dump({'duree': round(t, 3), 'mots': words, 'phrases': sents},
          open(f'{EP}/{tname}.json', 'w'), ensure_ascii=False, indent=1)
print(OUT, 'durée', round(t, 2), 's,', len(words), 'mots')
