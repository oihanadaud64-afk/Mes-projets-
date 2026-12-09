"""Monte un épisode : plans (episodes/<ep>/plans.py) + voix + horaires -> MP4 1080×1920 30 i/s.
Usage : python3 tools/render.py episodes/<ep> [--preview]"""
import importlib.util, json, math, os, subprocess, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, audio

EP = sys.argv[1].rstrip('/')
PREVIEW = '--preview' in sys.argv
FPS = 30
HERE = os.path.dirname(os.path.abspath(__file__))

spec = importlib.util.spec_from_file_location('plans', f'{EP}/plans.py')
plans = importlib.util.module_from_spec(spec); spec.loader.exec_module(plans)
tm = json.load(open(f'{EP}/timings.json'))
words = tm['mots']
DUR = round(tm['duree'] + 1.8, 2)   # la vidéo suit la longueur de la voix
WT0 = [w['debut'] for w in words]
_cum = [0]
for _s in json.load(open(f'{EP}/phrases.json')):
    _cum.append(_cum[-1] + len(_s))


def R(ref):
    """Référence de mot : index global, ou (phrase, mot dans la phrase)."""
    return _cum[ref[0]] + ref[1] if isinstance(ref, tuple) else ref


class _WT:
    def __getitem__(self, ref):
        return WT0[R(ref)]


WT = _WT()

# --- plans : début = horaire du mot indiqué
shots = []
for i, s in enumerate(plans.PLANS):
    start = 0.0 if i == 0 else WT[s['mot']]
    shots.append(dict(s, start=start))
for i, s in enumerate(shots):
    s['end'] = shots[i + 1]['start'] if i + 1 < len(shots) else DUR

# --- bruitages : whoosh à chaque coupe + ceux des plans + pop de chaque bulle/compteur
events = []
for i, s in enumerate(shots):
    if i:
        events.append((s['start'] - 0.06, 'whoosh', -20))
    for (w, name, g) in s.get('sfx', []):
        events.append((WT[w] if w is not None else s['start'], name, g))
    for (w, *_rest) in s.get('pops', []):
        events.append((WT[w], 'pop', -12))

out_dir = os.path.join(os.path.dirname(EP), '..', 'sortie')
os.makedirs(out_dir, exist_ok=True)
name = os.path.basename(EP)
mix = audio.mix(EP, DUR, events, os.path.join(HERE, '..', 'assets', 'boucle_serie.wav'))
audio.write_wav(f'{EP}/mix_brut.wav', mix)

# --- plans 3D : rendus une fois, en parallèle, gardés en cache (episodes/<ep>/cache_<largeur>/)
if getattr(plans, 'PRERENDU', False):
    import multiprocessing as mp, glob
    CACHE = f"{EP}/cache_{getattr(plans, 'RES', (0, 0))[0]}"
    os.makedirs(CACHE, exist_ok=True)
    if '--refaire' in sys.argv:
        for f in glob.glob(f'{CACHE}/*.png'):
            os.remove(f)
    only = None
    if '--plans' in sys.argv:
        only = [int(x) for x in sys.argv[sys.argv.index('--plans') + 1].split(',')]

    def _bg(i):
        path = f'{CACHE}/plan_{i:02d}.png'
        if not os.path.exists(path):
            shots[i]['bg']().save(path)
        return i

    todo = [i for i in range(len(shots)) if only is None or i in only]
    with mp.get_context('fork').Pool(int(os.environ.get('COEURS', '4'))) as pool:
        for k, i in enumerate(pool.imap_unordered(_bg, todo)):
            print(f'plan 3D {i} prêt ({k + 1}/{len(todo)})', flush=True)
    for i, s_ in enumerate(shots):
        path = f'{CACHE}/plan_{i:02d}.png'
        if os.path.exists(path):
            s_['bg'] = (lambda p=path: Image.open(p).convert('RGB'))


# --- sous-titres : mot courant
def word_at(t):
    for w in words:
        if w['debut'] <= t < w['fin'] + 0.02:
            return w
    return None


def frame(t, cache={}):
    s = next(x for x in shots if x['start'] <= t < x['end'] + 1e-6) if t < DUR else shots[-1]
    k = id(s)
    if k not in cache:
        cache.clear()
        cache[k] = s['bg']()
    bg = cache[k]
    tl = t - s['start']; d = s['end'] - s['start']
    zoom = 1.0 + s.get('zoom', 0.07) * min(tl / max(d, 0.1), 1.0)
    fx, fy = s.get('focus', (0.5, 0.45))
    cw, ch = lib.RW / zoom, lib.RH / zoom
    cx = fx * lib.RW; cy = fy * lib.RH
    shake = s.get('shake')
    if shake is not None and WT[shake] <= t < WT[shake] + 0.35:
        a = (WT[shake] + 0.35 - t) / 0.35 * 22
        cx += a * math.sin(t * 90); cy += a * math.cos(t * 77)
    x0 = min(max(cx - cw / 2, 0), lib.RW - cw); y0 = min(max(cy - ch / 2, 0), lib.RH - ch)
    img = bg.resize((lib.W, lib.H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
    if s.get('label'):
        lib.label(img, s['label'], s.get('label_yellow', True))
    for (w, kind, txt, x, y, *opt) in s.get('pops', []):
        sc = lib.pop(t, WT[w])
        if kind == 'bulle':
            lib.bubble(img, txt, x, y, sc, *(opt or []))
        elif kind == 'compteur':
            if callable(txt):
                txt = txt(t - WT[w])
            lib.counter(img, txt, x, y, sc, *(opt or []))
        elif kind == 'dessin' and sc > 0.01:
            txt(img, x, y, sc)
    w = word_at(t) if getattr(plans, 'SOUS_TITRES', True) else None
    if w:
        lib.subtitle(img, w['mot'].upper().rstrip('.,') if w['mot'] not in ('Dessous ?',) else 'DESSOUS ?', lib.pop(t, w['debut']))
    return img


if PREVIEW:
    sel = globals().get('only')
    for i, s in enumerate(shots):
        if sel is not None and i not in sel:
            continue
        t = (s['start'] + s['end']) / 2
        frame(t).save(f'{EP}/apercu_{i:02d}.jpg', quality=80)
    print('aperçus écrits'); sys.exit()

video = f'{EP}/video_seule.mp4'
p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{lib.W}x{lib.H}',
                      '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
                      video], stdin=subprocess.PIPE)
n = int(round(DUR * FPS))
for f in range(n):
    p.stdin.write(frame(f / FPS).tobytes())
    if f % 90 == 0:
        print(f'image {f}/{n}', flush=True)
p.stdin.close(); p.wait()

final = os.path.join(out_dir, f'{name}.mp4')
# normalisation -14 LUFS : mesure EBU R128, gain, puis limiteur (marge pour l'encodage AAC)
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{EP}/mix_brut.wav', '-af', 'ebur128', '-f', 'null', '-'],
                   capture_output=True, text=True).stderr
I = float(m[m.rindex('I:'):].split()[1])
ln = f'volume={-13.4 - I:.2f}dB,alimiter=limit=0.7:attack=2:release=60:level=false'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', video, '-i', f'{EP}/mix_brut.wav',
                '-af', ln,'-ar', '44100', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
                '-shortest', '-movflags', '+faststart', final], check=True)
print('->', final)
