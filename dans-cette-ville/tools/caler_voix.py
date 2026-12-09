"""Cale une voix enregistrée (ElevenLabs, micro…) sur le script d'un épisode.
- raccourcit les blancs trop longs, ajuste le débit pour tenir la durée voulue (sans changer la hauteur) ;
- retrouve le début de chaque bout de phrase sur les vraies pauses (programmation dynamique) ;
- place chaque mot sur les zones parlées.
Entrées : episodes/<ep>/texte.txt (une ligne = une phrase du plan par plan) + le fichier audio.
Sorties : phrases.json, voix.wav, timings.json  (render.py s'utilise ensuite tel quel).
Usage : python3 tools/caler_voix.py episodes/<ep> audio.mp3 [--duree 90]
"""
import json, re, subprocess, sys, wave
import numpy as np

EP, SRC = sys.argv[1].rstrip('/'), sys.argv[2]
A = sys.argv[3:]
TOTAL = float(A[A.index('--duree') + 1]) if '--duree' in A else 90.0
LEAD, TAIL = 0.35, 1.8
SR = 44100; FR = int(0.01 * SR)
VOW = set('aeiouyàâäéèêëîïôöùûüœ')


def ff(args, inp=None):
    return subprocess.run(['ffmpeg', '-loglevel', 'error'] + args, input=inp, capture_output=True, check=True).stdout


def load(path, filt='anull'):
    raw = ff(['-i', path, '-af', filt, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    return np.frombuffer(raw, np.float32).copy()


def env(a):
    n = len(a) // FR
    return np.sqrt((a[: n * FR].reshape(n, FR) ** 2).mean(1) + 1e-12)


def silent(a):
    e = env(a)
    return e < 0.06 * np.percentile(e, 95)


def runs(m, minlen=1):
    out, i = [], 0
    while i < len(m):
        if m[i]:
            j = i
            while j < len(m) and m[j]:
                j += 1
            if j - i >= minlen:
                out.append((i, j))
            i = j
        else:
            i += 1
    return out


def weight(w):
    w = w.lower()
    return sum(c.isalpha() for c in w) + 1.5 * sum(c in VOW for c in w) + 1


# ---- texte -> phrases (lignes) -> bouts (coupés aux . ? ! :) -> mots
lines = [l.strip() for l in open(f'{EP}/texte.txt') if l.strip()]
phrases = [[[w, ''] for w in l.split()] for l in lines]
json.dump(phrases, open(f'{EP}/phrases.json', 'w'), ensure_ascii=False)
bouts = []                                   # liste de listes de mots
for l in lines:
    for s in re.split(r'(?<=[.?!:])\s+', l):
        if s:
            bouts.append(s.split())

# ---- audio : nettoyage des bords + blancs > 0,3 s ramenés à 0,25 s
a = load(SRC)
m = silent(a); sp = np.nonzero(~m)[0]
a = a[max(sp[0] - 3, 0) * FR: (sp[-1] + 6) * FR]
m = silent(a); parts, last = [], 0
for i, j in runs(m):
    if (j - i) * FR / SR > 0.30 and i > 0 and j < len(m):
        k = int(0.125 * SR); parts.append(a[last: i * FR + k]); last = j * FR - k
parts.append(a[last:]); a = np.concatenate(parts)

# ---- débit : on tient la durée demandée
target = TOTAL - LEAD - TAIL
tempo = len(a) / SR / target
if abs(tempo - 1) > 0.005:
    if not 0.8 <= tempo <= 1.35:
        print(f'attention : facteur de débit {tempo:.2f} (la voix sera très modifiée)')
    a = np.frombuffer(ff(['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={tempo:.4f}',
                          '-f', 'f32le', '-'], a.astype(np.float32).tobytes()), np.float32).copy()
print(f'débit ×{tempo:.3f}, voix {len(a) / SR:.2f} s')

# ---- frontières des bouts sur les vraies pauses (programmation dynamique sur les durées)
m = silent(a); nfr = len(m)
rr = runs(m, minlen=5)                                         # pauses ≥ 50 ms
cand = [(i + j) / 2 for i, j in rr]; clen = [j - i for i, j in rr]
wb = np.array([sum(weight(w) for w in b) for b in bouts], float)
pos = np.array([0.0] + cand + [float(nfr)])                    # 0 = début, S+1 = fin
plen = np.array([0] + clen + [0], float)
dur_exp = wb / wb.sum() * nfr                                  # durée attendue de chaque bout (trames)
K, S = len(bouts), len(cand)
INF = 1e18


def seg_cost(d, e):
    return ((d - e) / (0.35 * e + 15)) ** 2


# cost[k, s] : k bouts placés, le k-ième finit à la position s
cost = np.full((K + 1, S + 2), INF); back = np.zeros((K + 1, S + 2), int)
cost[0, 0] = 0
for k in range(1, K + 1):
    last = k == K
    for s in ([S + 1] if last else range(1, S + 1)):
        prev = cost[k - 1, :s]
        if not np.isfinite(prev).any() or prev.min() >= INF:
            continue
        c = prev + seg_cost(pos[s] - pos[:s], dur_exp[k - 1])
        p = int(np.argmin(c))
        bonus = 0 if last else -0.25 * min(plen[s], 30) / 10
        cost[k, s] = c[p] + bonus; back[k, s] = p
s = S + 1; idx = []
for k in range(K, 0, -1):
    idx.append(s); s = back[k, s]
idx = list(reversed(idx))[:-1]
bounds = [0] + [int(pos[i]) for i in idx] + [nfr]

# ---- mots : répartis sur les trames parlées de chaque bout
voiced = ~m; words = []
for b, (f0, f1) in zip(bouts, zip(bounds[:-1], bounds[1:])):
    v = voiced[f0:f1]; cum = np.concatenate([[0], np.cumsum(v)]); tv = max(cum[-1], 1)
    ws = [weight(w) for w in b]; W = sum(ws); acc = 0
    for w, wt in zip(b, ws):
        s0 = int(np.searchsorted(cum, acc / W * tv, 'right')) - 1; acc += wt
        s1 = int(np.searchsorted(cum, acc / W * tv, 'left'))
        words.append({'mot': w, 'debut': round(LEAD + (f0 + max(s0, 0)) * FR / SR, 3),
                      'fin': round(LEAD + (f0 + s1) * FR / SR, 3)})

# phrases (lignes du texte) : horaires depuis les mots
sents, k = [], 0
for l in lines:
    n = len(l.split())
    sents.append({'texte': l, 'debut': words[k]['debut'], 'fin': words[k + n - 1]['fin']}); k += n

y = np.concatenate([np.zeros(int(LEAD * SR)), a]); y = y / np.abs(y).max() * 0.9
with wave.open(f'{EP}/voix.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((y * 32767).astype(np.int16).tobytes())
json.dump({'duree': round(len(y) / SR, 3), 'mots': words, 'phrases': sents, 'voix': 'enregistrée'},
          open(f'{EP}/timings.json', 'w'), ensure_ascii=False, indent=1)
print('ok :', len(words), 'mots,', len(bouts), 'bouts de phrase,', S, 'pauses trouvées')
r = [(bounds[i + 1] - bounds[i]) / dur_exp[i] for i in range(K)]
print('écart durée réelle/attendue : min %.2f max %.2f' % (min(r), max(r)))
