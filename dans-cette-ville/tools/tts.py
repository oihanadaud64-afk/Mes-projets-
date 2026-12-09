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


def synth(ph, trim=True):
    x = np.array([ids(ph)], dtype=np.int64)
    feed = {'input': x, 'input_lengths': np.array([x.shape[1]], np.int64),
            'scales': np.array([NS, 1.0 if TEMPO else 1 / SPEED, NW], np.float32)}
    if SID is not None:
        feed['sid'] = np.array([int(SID)], np.int64)
    a = sess.run(None, feed)[0].squeeze()
    filt = [f'atempo={SPEED}'] if TEMPO else []
    filt.append('aresample=44100' if MSR != SR else 'anull')
    a = ff(a, MSR, ','.join(filt))
    if not trim:
        return a
    nz = np.nonzero(np.abs(a) > 0.02 * np.abs(a).max())[0]   # coupe les blancs de bord
    return a[max(nz[0] - 200, 0): nz[-1] + 800]


VOW = set('aeiouyɑɛɔœəøɥ')
FR = int(0.01 * SR)                      # trames de 10 ms


def wweight(ipa):
    return sum(1 for c in ipa if c.isalpha()) + 2 * sum(1 for c in ipa if c in VOW) + 1


def envelope(a):
    n = len(a) // FR
    return np.sqrt((a[: n * FR].reshape(n, FR) ** 2).mean(1) + 1e-12)


def silent_mask(a):
    e = envelope(a)
    return e < 0.05 * np.percentile(e, 95)


def runs(mask):
    out, i = [], 0
    while i < len(mask):
        if mask[i]:
            j = i
            while j < len(mask) and mask[j]:
                j += 1
            out.append((i, j)); i = j
        else:
            i += 1
    return out


def fade(a, ms_in=8, ms_out=25):
    a = a.copy(); ni, no = int(ms_in * SR / 1000), int(ms_out * SR / 1000)
    a[:ni] *= np.linspace(0, 1, ni); a[-no:] *= np.linspace(1, 0, no)
    return a


def squeeze_pauses(a, maxp=0.26, keep=0.2):
    """Raccourcit les pauses internes trop longues (> maxp s) à `keep` s."""
    m = silent_mask(a); parts, last = [], 0
    for i, j in runs(m):
        if (j - i) * FR / SR > maxp and i > 0 and j < len(m):
            k = int(keep * SR / 2)
            parts += [a[last: i * FR + k]]
            last = j * FR - k
    parts.append(a[last:])
    return np.concatenate(parts)


def place_words(seg, s, t0):
    """Répartit les mots d'une phrase sur les zones parlées du segment (pas sur les pauses)."""
    voiced = ~silent_mask(seg)
    cumv = np.concatenate([[0], np.cumsum(voiced)]); tot_v = max(cumv[-1], 1)
    ws = [wweight(w[1]) for w in s]; W = sum(ws); acc = 0; out = []
    for (txt, _), wt in zip(s, ws):
        f0, f1 = acc / W * tot_v, (acc + wt) / W * tot_v; acc += wt
        i0 = int(np.searchsorted(cumv, f0, 'left')); i1 = int(np.searchsorted(cumv, f1, 'left'))
        out.append({'mot': txt, 'debut': round(t0 + max(i0 - 1, 0) * FR / SR, 3), 'fin': round(t0 + i1 * FR / SR, 3)})
    return out


def sentence_ipa(s):
    ph = ' '.join(w[1] for w in s)
    return ph if ph.rstrip()[-1] in '.?!' else ph + '.'


sentences = json.load(open(f'{EP}/phrases.json'))
if NPHR:
    sentences = sentences[:NPHR]

# paragraphes de ~25 à 40 mots, lus d'une traite : l'intonation et les respirations restent naturelles
groups, cur = [], []
for s in sentences:
    cur.append(s)
    if sum(len(x) for x in cur) >= 26:
        groups.append(cur); cur = []
if cur:
    groups.append(cur)

audio, t, words, sents = [np.zeros(int(LEAD * SR))], LEAD, [], []
PAUSE_MAX = 0.24                        # pause max entre deux phrases (s)
for g in groups:
    a = synth(' '.join(sentence_ipa(s) for s in g), trim=False)
    m = silent_mask(a)
    sp = np.nonzero(~m)[0]; first, last = sp[0], sp[-1] + 1      # trames parlées extrêmes
    # frontières attendues (proportion de phonèmes), puis recherche de la vraie pause la plus proche
    # durée de chaque phrase lue seule = meilleure estimation de sa place dans la lecture continue
    lens = np.array([len(synth(sentence_ipa(s))) / FR + 12 for s in g], float)
    exp = first + np.cumsum(lens)[:-1] / lens.sum() * (last - first)
    rr = [r for r in runs(m) if first < r[0] and r[1] < last]
    cuts, used = [], set()
    for e in exp:
        cand = [(abs((r[0] + r[1]) / 2 - e) - 0.6 * min(r[1] - r[0], 25), k) for k, r in enumerate(rr)
                if k not in used and abs((r[0] + r[1]) / 2 - e) < 70]
        if cand:
            _, k = min(cand); used.add(k); cuts.append(rr[k])
        else:
            c = int(e); cuts.append((c, c))
    cuts.sort()
    bounds = [(max(first - 6, 0), None)] + [(c[0], c[1]) for c in cuts] + [(None, min(last + 4, len(m)))]
    for i, s in enumerate(g):
        st = bounds[i][1] if i else bounds[0][0]
        en = bounds[i + 1][0] if i + 1 < len(bounds) - 1 else bounds[-1][1]
        st = max(st - 3, 0) if i else st                     # 30 ms d'attaque gardés
        seg = a[st * FR: (en + 3) * FR]                       # 30 ms de queue gardés
        seg = fade(squeeze_pauses(seg))
        ws = place_words(seg, s, t)
        words += ws
        sents.append({'texte': ' '.join(w[0] for w in s), 'debut': round(t, 3), 'fin': round(t + len(seg) / SR, 3)})
        # pause réelle de la lecture, plafonnée
        if i + 1 < len(g):
            p = min((cuts[i][1] - cuts[i][0]) * FR / SR, PAUSE_MAX)
        else:
            p = 0.16
        p = max(p - 0.06, 0.02)
        audio += [seg, np.zeros(int(p * SR))]
        t += len(seg) / SR + p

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
